-- sql/ddl.sql
-- Core tables for Talimi relational schema

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE boards (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE standards (
  id TEXT PRIMARY KEY,
  board_id TEXT NOT NULL REFERENCES boards(id),
  name TEXT NOT NULL
);

CREATE TABLE subjects (
  id TEXT PRIMARY KEY,
  standard_id TEXT NOT NULL REFERENCES standards(id),
  name TEXT NOT NULL
);

CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES subjects(id),
  title TEXT NOT NULL,
  ordering INT DEFAULT 0
);

CREATE TABLE teachers (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  bio TEXT,
  rating NUMERIC(2,1) DEFAULT 0
);

CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES teachers(user_id),
  board_id TEXT REFERENCES boards(id),
  standard_id TEXT REFERENCES standards(id),
  subject_id TEXT REFERENCES subjects(id),
  title TEXT,
  price NUMERIC(10,2),
  type TEXT,
  published BOOLEAN DEFAULT false
);

CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id),
  start_at TIMESTAMP WITH TIME ZONE,
  end_at TIMESTAMP WITH TIME ZONE,
  mode TEXT,
  agora_channel TEXT,
  capacity INT,
  recording_id UUID,
  status TEXT
);

CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id),
  student_id UUID REFERENCES users(id),
  status TEXT,
  payment_id UUID
);

CREATE TABLE attendances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id),
  student_id UUID REFERENCES users(id),
  joined_at TIMESTAMP WITH TIME ZONE,
  left_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  amount NUMERIC(10,2),
  currency TEXT,
  gateway_id TEXT,
  status TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE recordings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id),
  storage_path TEXT,
  visibility TEXT
);

