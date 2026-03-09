-- Initial Schema for Trading Tracker

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Trades Table
CREATE TABLE IF NOT EXISTS trades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  points NUMERIC NOT NULL DEFAULT 0,
  taxes NUMERIC NOT NULL DEFAULT 0,
  status TEXT CHECK (status IN ('win', 'loss', 'neutral')),
  notes TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Settings Table (Single row for now, or can be per user if auth is added)
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  password TEXT DEFAULT '1234',
  theme TEXT DEFAULT 'atual',
  initial_capital NUMERIC DEFAULT 500,
  monthly_goal NUMERIC DEFAULT 1000,
  point_value NUMERIC DEFAULT 0.2,
  default_tax NUMERIC DEFAULT 2.5,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  CONSTRAINT single_row CHECK (id = 1)
);

-- Insert default settings if not exists
INSERT INTO settings (id, password, theme, initial_capital, monthly_goal, point_value, default_tax)
VALUES (1, '1234', 'atual', 500, 1000, 0.2, 2.5)
ON CONFLICT (id) DO NOTHING;
