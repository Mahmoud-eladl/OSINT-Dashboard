-- Enable PostGIS and full-text / trigram search extensions for OSINT Geo-Intelligence
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
