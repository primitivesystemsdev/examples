-- Synthetic tickets for a new, disposable PostgreSQL 17 database only.
BEGIN;
CREATE TABLE public.support_tickets (
  owner text NOT NULL, ticket integer NOT NULL, opened_on date NOT NULL,
  priority text NOT NULL, first_reply_on date, closed_on date,
  PRIMARY KEY(owner,ticket)
);

INSERT INTO public.support_tickets VALUES
  ('violet',1,'2026-05-03','normal',NULL,NULL),
  ('violet',2,'2026-05-12','urgent',NULL,NULL),
  ('violet',3,'2026-05-15','urgent',NULL,NULL),
  ('violet',4,'2026-05-19','urgent',NULL,NULL),
  ('violet',5,'2026-05-20','urgent',NULL,NULL),
  ('violet',6,'2026-01-12','urgent','2026-01-13',NULL),
  ('violet',7,'2026-02-12','urgent',NULL,'2026-02-15'),
  ('mint',1,'2026-02-10','urgent',NULL,NULL);
COMMIT;
