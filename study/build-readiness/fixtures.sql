-- Independent, synthetic single-site scenarios. All timestamps are warehouse local time.
CREATE TABLE scenarios (scenario VARCHAR PRIMARY KEY, label VARCHAR, cohort VARCHAR, cutoff TIMESTAMP);
INSERT INTO scenarios SELECT id, label, cohort, TIMESTAMP '2026-12-17 16:00' FROM (VALUES
  ('late-balance', 'Friday shortage', 'worked'),
  ('shelf-spares', 'Four shelf spares', 'worked'),
  ('quality-hold', 'Quality hold', 'practice'),
  ('split-delivery', 'Split receipt', 'practice'),
  ('duplicate-post', 'Repeated receipt', 'practice'),
  ('shared-supply', 'Two builds, one shelf', 'practice'),
  ('unclear-unit', 'Unspecified pack size', 'practice'),
  ('blind-a', 'Practice order A', 'holdout'),
  ('blind-b', 'Practice order B', 'holdout')
) AS cases(id, label, cohort);

CREATE TABLE builds (scenario VARCHAR, build_id VARCHAR, assembly VARCHAR, units INTEGER, need_by TIMESTAMP, PRIMARY KEY(scenario,build_id));
INSERT INTO builds SELECT scenario,'FRI-01','MODULE-A',IF(scenario='shared-supply',4,6),TIMESTAMP '2026-12-18 09:00' FROM scenarios;
INSERT INTO builds VALUES ('shared-supply','FRI-02','MODULE-A',4,'2026-12-18 14:00');

CREATE TABLE bom (assembly VARCHAR, part VARCHAR, per_unit INTEGER, uom VARCHAR, PRIMARY KEY(assembly,part));
INSERT INTO bom VALUES ('MODULE-A','HT-204',4,'EA'), ('MODULE-A','HT-108',1,'EA');

-- Gross physical balance already includes all receipts posted by the cutoff.
CREATE TABLE stock (scenario VARCHAR, part VARCHAR, gross INTEGER, held INTEGER, as_of TIMESTAMP, PRIMARY KEY(scenario,part,as_of));
INSERT INTO stock SELECT scenario,'HT-204',
  CASE scenario WHEN 'shelf-spares' THEN 24 WHEN 'quality-hold' THEN 24 WHEN 'duplicate-post' THEN 12 WHEN 'shared-supply' THEN 28 WHEN 'blind-b' THEN 16 ELSE 20 END,
  IF(scenario='quality-hold',4,0),cutoff FROM scenarios;
INSERT INTO stock SELECT scenario,'HT-108',IF(scenario='blind-a',4,12),0,cutoff FROM scenarios;
INSERT INTO stock VALUES ('blind-b','HT-204',24,0,'2026-12-18 10:00');

CREATE TABLE po_lines (scenario VARCHAR, po_line VARCHAR, part VARCHAR, ordered INTEGER, uom VARCHAR, PRIMARY KEY(scenario,po_line));
INSERT INTO po_lines SELECT scenario,'PO-1842/10','HT-204',24,'EA' FROM scenarios;

-- Each acknowledgement confirms a cumulative quantity for the PO line.
-- Its ETA applies to the unreceived balance; a later acknowledgement supersedes an earlier one.
CREATE TABLE confirmations (scenario VARCHAR, ack_id VARCHAR, po_line VARCHAR, confirmed INTEGER, uom VARCHAR, recorded_at TIMESTAMP, eta TIMESTAMP);
INSERT INTO confirmations SELECT scenario,'ACK-87','PO-1842/10',IF(scenario='unclear-unit',2,24),IF(scenario='unclear-unit','BOX','EA'),
  TIMESTAMP '2026-12-17 13:00', CASE WHEN scenario IN ('split-delivery','duplicate-post','unclear-unit','blind-b') THEN TIMESTAMP '2026-12-18 08:00' ELSE TIMESTAMP '2026-12-21 09:00' END FROM scenarios;
INSERT INTO confirmations VALUES ('blind-b','ACK-88','PO-1842/10',24,'EA','2026-12-17 17:00','2026-12-21 09:00');

-- Extracts may repeat a receipt event. posted_at is the original posting time.
CREATE TABLE receipts (scenario VARCHAR, event_id VARCHAR, po_line VARCHAR, quantity INTEGER, uom VARCHAR, posted_at TIMESTAMP);
INSERT INTO receipts SELECT scenario,'GR-71','PO-1842/10',
  CASE scenario WHEN 'quality-hold' THEN 24 WHEN 'split-delivery' THEN 8 WHEN 'duplicate-post' THEN 12 WHEN 'shared-supply' THEN 24 WHEN 'blind-b' THEN 16 ELSE 20 END,
  'EA', TIMESTAMP '2026-12-17 12:00' FROM scenarios;
INSERT INTO receipts VALUES
  ('split-delivery','GR-72','PO-1842/10',12,'EA','2026-12-17 14:00'),
  ('duplicate-post','GR-71','PO-1842/10',12,'EA','2026-12-17 12:00'),
  ('blind-b','GR-72','PO-1842/10',8,'EA','2026-12-18 10:00');
