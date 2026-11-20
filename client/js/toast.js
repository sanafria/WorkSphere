/**
 * WorkSphere - Lightweight Toast Notification Bridge
 * Provides global toast helper if WorkSphereShell is active or creates a standalone toast container.
 */
(function (global) {
  'use strict';

  function showToast(message, type = 'info') {
    if (global.WorkSphereShell && typeof global.WorkSphereShell.showToast === 'function') {
      return global.WorkSphereShell.showToast(message, type);
    }

    let container = document.getElementById('wsToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'wsToastContainer';
      container.style.position = 'fixed';
      container.style.bottom = '20px';
      container.style.right = '20px';
      container.style.zIndex = '999999';
      container.style.display = 'flex';
      container.style.flexDirection = 'column';
      container.style.gap = '8px';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const bg = type === 'success' ? '#10B981' : (type === 'error' ? '#EF4444' : (type === 'warning' ? '#F59E0B' : '#3B82F6'));
    toast.style.background = bg;
    toast.style.color = '#FFFFFF';
    toast.style.padding = '10px 16px';
    toast.style.borderRadius = '8px';
    toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
    toast.style.fontSize = '0.85rem';
    toast.style.fontWeight = '500';
    toast.style.transition = 'all 0.3s ease';
    toast.textContent = message;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  global.showToast = showToast;
  global.Toast = { show: showToast };
})(window);
