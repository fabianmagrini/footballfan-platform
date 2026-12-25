CREATE TEMP TABLE ff_vector_check(id int PRIMARY KEY, embedding vector(2)) ON COMMIT DROP;
INSERT INTO ff_vector_check VALUES(1,'[2,1]'),(2,'[3,4]');
CREATE INDEX ON ff_vector_check USING hnsw(embedding vector_l2_ops);
SET LOCAL enable_seqscan=off;
SELECT id FROM ff_vector_check ORDER BY embedding <-> '[3,3]' LIMIT 1;
