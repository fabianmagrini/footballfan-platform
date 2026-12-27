-- PostgreSQL expanded the original view before allow_ai was introduced.
CREATE OR REPLACE VIEW pollable_sources AS
SELECT * FROM sources WHERE enabled AND review_state='approved'
 AND allow_fetch AND allow_links AND allow_headline
 AND method IN ('rss','atom','api','official') AND parser_version='1';
