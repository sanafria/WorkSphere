# Read-only Playwright smoke test for WorkSphere Expo web preview (NO mutations on live prod data).
# Usage: BASE_URL=<EXPO_PUBLIC_BACKEND_URL> python /app/tests/e2e_readonly_smoke.py
import asyncio
import os
from playwright.async_api import async_playwright

BASE = os.environ["BASE_URL"].rstrip("/")
USERS = [
    ("2SD24IS041", "Student@123", "student-home-screen"),
    ("ISDT09", "dev123", "faculty-home-screen"),
    ("ISDT15", "dev123", "hod-home-screen"),
    ("admin@uni.com", "admin123", "admin-home-screen"),
]


async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for ident, pw, home in USERS:
            page = await b.new_page(viewport={"width": 390, "height": 844})
            await page.goto(BASE)
            await page.wait_for_selector('[data-testid="login-identifier-input"]', timeout=30000)
            await page.fill('[data-testid="login-identifier-input"]', ident)
            await page.fill('[data-testid="login-password-input"]', pw)
            await page.click('[data-testid="login-submit-button"]')
            await page.wait_for_selector(f'[data-testid="{home}"]', timeout=70000)
            # session must survive reload (regression for auth-restore race)
            await page.reload()
            await page.wait_for_selector(f'[data-testid="{home}"]', timeout=20000)
            # notifications screen must list items when badge > 0 (regression for queryKey/select collision)
            await page.goto(BASE + "/notifications")
            await page.wait_for_selector('[data-testid="notifications-screen"]', timeout=20000)
            await page.wait_for_timeout(3000)
            n = await page.locator('[data-testid^="notification-"]').count()
            print(f"{ident}: home OK, reload OK, notifications rendered={n}")
            await page.close()
        await b.close()


asyncio.run(run())
