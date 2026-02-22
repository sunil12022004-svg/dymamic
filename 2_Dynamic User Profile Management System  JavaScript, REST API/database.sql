-- Database Create Script for User Profile Management System
CREATE DATABASE IF NOT EXISTS user_profiles_db;
USE user_profiles_db;

-- Table Structure
CREATE TABLE IF NOT EXISTS user_data (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'Active',
    resume_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert Dummy Data
INSERT INTO user_data (name, email, password, role, status) VALUES 
('Karthi', 'karthi@example.com', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.zPyHNZ2', 'Administrator', 'Active'),
('John Doe', 'john.doe@example.com', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.zPyHNZ2', 'User', 'Active'),
('Jane Smith', 'jane.smith@example.com', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.zPyHNZ2', 'Editor', 'Inactive');
