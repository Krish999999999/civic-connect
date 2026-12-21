-- Reference Seed Data for PostgreSQL (Categories & Municipal Departments)

INSERT INTO categories (category_name, description, sla_hours) VALUES
  ('Road and pothole issues', 'Potholes, cracked asphalt, damaged sidewalks, and road signage hazards.', 72),
  ('Garbage and waste management', 'Uncollected trash, overflowing bins, illegal dumping, and recycling issues.', 24),
  ('Water supply problems', 'Pipe leaks, water main breaks, low pressure, and water quality concerns.', 12),
  ('Drainage and sewage', 'Blocked storm drains, sewage overflows, flooding, and foul odor complaints.', 24),
  ('Streetlight failures', 'Non-functioning streetlights, flickering lamps, and exposed wiring.', 48),
  ('Public sanitation', 'Public restroom upkeep, pest control, street sweeping, and hygiene issues.', 36),
  ('Other municipal issues', 'Park maintenance, noise complaints, fallen trees, and general civic matters.', 96)
ON CONFLICT (category_name) DO NOTHING;

INSERT INTO departments (department_name, description, contact_email) VALUES
  ('Public Works & Roads', 'Roadway resurfacing, pothole patching, curbs, sidewalks, and traffic signs.', 'roads@civicconnect.gov'),
  ('Sanitation & Waste Management', 'Curbside waste pickup, public bin servicing, and street cleanliness.', 'sanitation@civicconnect.gov'),
  ('Water Resources Department', 'Municipal water distribution, leak repair, and quality monitoring.', 'water@civicconnect.gov'),
  ('Drainage & Wastewater', 'Stormwater channels, culvert maintenance, and sewer line operations.', 'drainage@civicconnect.gov'),
  ('Electrical & Street Lighting', 'Streetlight grid upkeep, LED retrofits, and electrical safety.', 'lighting@civicconnect.gov'),
  ('Parks & Municipal Services', 'Public spaces, urban forestry, code enforcement, and miscellaneous requests.', 'services@civicconnect.gov')
ON CONFLICT (department_name) DO NOTHING;
