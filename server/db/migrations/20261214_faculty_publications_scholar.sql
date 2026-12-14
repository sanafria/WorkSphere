-- Migration: Google Scholar Profile Metadata & Publications Table
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS scholar_user_id VARCHAR(64);
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS scholar_url TEXT;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS orcid_id VARCHAR(64);
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS ad_scientific_url TEXT;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS auto_sync_scholar BOOLEAN DEFAULT FALSE;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS last_scholar_sync TIMESTAMPTZ;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS citations_all INT DEFAULT 0;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS h_index INT DEFAULT 0;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS i10_index INT DEFAULT 0;

CREATE TABLE IF NOT EXISTS faculty_publications (
    pub_id SERIAL PRIMARY KEY,
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    authors TEXT,
    venue VARCHAR(350),
    pub_type VARCHAR(40) DEFAULT 'Article',
    cited_by INT DEFAULT 0,
    year INT,
    article_url TEXT,
    scholar_citation_url TEXT,
    doi VARCHAR(150),
    source VARCHAR(50) DEFAULT 'Google Scholar',
    external_id VARCHAR(200),
    display_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (faculty_id, title)
);

CREATE INDEX IF NOT EXISTS idx_faculty_pub_fac ON faculty_publications(faculty_id);
CREATE INDEX IF NOT EXISTS idx_faculty_pub_year ON faculty_publications(year DESC);

