-- Default categories for Knowledge Management System
-- Thai financial services categories with hierarchical structure

-- Root categories
INSERT INTO categories (id, name, name_th, description, description_th, parent_id, path, level, sort_order) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Finance', 'การเงิน', 'Financial documents and reports', 'เอกสารและรายงานทางการเงิน', NULL, '/finance', 0, 1),
('550e8400-e29b-41d4-a716-446655440002', 'Operations', 'การดำเนินงาน', 'Operational procedures and guidelines', 'ขั้นตอนและแนวทางการดำเนินงาน', NULL, '/operations', 0, 2),
('550e8400-e29b-41d4-a716-446655440003', 'Compliance', 'การปฏิบัติตามกฎระเบียบ', 'Regulatory compliance and legal documents', 'เอกสารการปฏิบัติตามกฎระเบียบและกฎหมาย', NULL, '/compliance', 0, 3),
('550e8400-e29b-41d4-a716-446655440004', 'Human Resources', 'ทรัพยากรบุคคล', 'HR policies and employee documentation', 'นโยบายทรัพยากรบุคคลและเอกสารพนักงาน', NULL, '/hr', 0, 4),
('550e8400-e29b-41d4-a716-446655440005', 'Technology', 'เทคโนโลยี', 'IT systems and technical documentation', 'ระบบไอทีและเอกสารทางเทคนิค', NULL, '/technology', 0, 5);

-- Finance subcategories
INSERT INTO categories (id, name, name_th, description, description_th, parent_id, path, level, sort_order) VALUES
('550e8400-e29b-41d4-a716-446655440011', 'Financial Reports', 'รายงานทางการเงิน', 'Monthly and annual financial reports', 'รายงานทางการเงินรายเดือนและรายปี', '550e8400-e29b-41d4-a716-446655440001', '/finance/reports', 1, 1),
('550e8400-e29b-41d4-a716-446655440012', 'Budgets', 'งบประมาณ', 'Budget planning and tracking documents', 'เอกสารการวางแผนและติดตามงบประมาณ', '550e8400-e29b-41d4-a716-446655440001', '/finance/budgets', 1, 2),
('550e8400-e29b-41d4-a716-446655440013', 'Audits', 'การตรวจสอบ', 'Internal and external audit reports', 'รายงานการตรวจสอบภายในและภายนอก', '550e8400-e29b-41d4-a716-446655440001', '/finance/audits', 1, 3),
('550e8400-e29b-41d4-a716-446655440014', 'Tax Documents', 'เอกสารภาษี', 'Tax filings and related documentation', 'การยื่นภาษีและเอกสารที่เกี่ยวข้อง', '550e8400-e29b-41d4-a716-446655440001', '/finance/tax', 1, 4);

-- Operations subcategories
INSERT INTO categories (id, name, name_th, description, description_th, parent_id, path, level, sort_order) VALUES
('550e8400-e29b-41d4-a716-446655440021', 'Procedures', 'ขั้นตอนการทำงาน', 'Standard operating procedures', 'ขั้นตอนการปฏิบัติงานมาตรฐาน', '550e8400-e29b-41d4-a716-446655440002', '/operations/procedures', 1, 1),
('550e8400-e29b-41d4-a716-446655440022', 'Quality Control', 'การควบคุมคุณภาพ', 'Quality assurance and control processes', 'กระบวนการประกันและควบคุมคุณภาพ', '550e8400-e29b-41d4-a716-446655440002', '/operations/quality', 1, 2),
('550e8400-e29b-41d4-a716-446655440023', 'Risk Management', 'การจัดการความเสี่ยง', 'Risk assessment and mitigation strategies', 'การประเมินความเสี่ยงและกลยุทธ์การลดความเสี่ยง', '550e8400-e29b-41d4-a716-446655440002', '/operations/risk', 1, 3),
('550e8400-e29b-41d4-a716-446655440024', 'Customer Service', 'บริการลูกค้า', 'Customer service guidelines and protocols', 'แนวทางและขั้นตอนการบริการลูกค้า', '550e8400-e29b-41d4-a716-446655440002', '/operations/customer-service', 1, 4);

-- Compliance subcategories
INSERT INTO categories (id, name, name_th, description, description_th, parent_id, path, level, sort_order) VALUES
('550e8400-e29b-41d4-a716-446655440031', 'Regulatory Requirements', 'ข้อกำหนดด้านกฎระเบียบ', 'Government and regulatory compliance documents', 'เอกสารการปฏิบัติตามกฎระเบียบของรัฐและหน่วยงานกำกับ', '550e8400-e29b-41d4-a716-446655440003', '/compliance/regulatory', 1, 1),
('550e8400-e29b-41d4-a716-446655440032', 'Legal Documents', 'เอกสารทางกฎหมาย', 'Contracts, agreements, and legal filings', 'สัญญา ข้อตกลง และเอกสารทางกฎหมาย', '550e8400-e29b-41d4-a716-446655440003', '/compliance/legal', 1, 2),
('550e8400-e29b-41d4-a716-446655440033', 'Policies', 'นโยบาย', 'Company policies and procedures', 'นโยบายและขั้นตอนของบริษัท', '550e8400-e29b-41d4-a716-446655440003', '/compliance/policies', 1, 3),
('550e8400-e29b-41d4-a716-446655440034', 'Training Materials', 'เอกสารการฝึกอบรม', 'Compliance training and certification materials', 'เอกสารการฝึกอบรมและการรับรองด้านการปฏิบัติตามกฎระเบียบ', '550e8400-e29b-41d4-a716-446655440003', '/compliance/training', 1, 4);

-- HR subcategories
INSERT INTO categories (id, name, name_th, description, description_th, parent_id, path, level, sort_order) VALUES
('550e8400-e29b-41d4-a716-446655440041', 'Employee Handbook', 'คู่มือพนักงาน', 'Employee policies and guidelines', 'นโยบายและแนวทางสำหรับพนักงาน', '550e8400-e29b-41d4-a716-446655440004', '/hr/handbook', 1, 1),
('550e8400-e29b-41d4-a716-446655440042', 'Benefits', 'สวัสดิการ', 'Employee benefits and compensation information', 'ข้อมูลสวัสดิการและค่าตอบแทนพนักงาน', '550e8400-e29b-41d4-a716-446655440004', '/hr/benefits', 1, 2),
('550e8400-e29b-41d4-a716-446655440043', 'Performance Management', 'การจัดการผลงาน', 'Performance evaluation and development processes', 'กระบวนการประเมินผลงานและการพัฒนา', '550e8400-e29b-41d4-a716-446655440004', '/hr/performance', 1, 3),
('550e8400-e29b-41d4-a716-446655440044', 'Recruitment', 'การสรรหา', 'Hiring processes and job descriptions', 'กระบวนการจ้างงานและคำอธิบายงาน', '550e8400-e29b-41d4-a716-446655440004', '/hr/recruitment', 1, 4);

-- Technology subcategories
INSERT INTO categories (id, name, name_th, description, description_th, parent_id, path, level, sort_order) VALUES
('550e8400-e29b-41d4-a716-446655440051', 'System Documentation', 'เอกสารระบบ', 'Technical system documentation and manuals', 'เอกสารและคู่มือระบบเทคนิค', '550e8400-e29b-41d4-a716-446655440005', '/technology/systems', 1, 1),
('550e8400-e29b-41d4-a716-446655440052', 'Security Policies', 'นโยบายความปลอดภัย', 'IT security policies and procedures', 'นโยบายและขั้นตอนความปลอดภัยไอที', '550e8400-e29b-41d4-a716-446655440005', '/technology/security', 1, 2),
('550e8400-e29b-41d4-a716-446655440053', 'User Guides', 'คู่มือผู้ใช้', 'Software and system user guides', 'คู่มือผู้ใช้ซอฟต์แวร์และระบบ', '550e8400-e29b-41d4-a716-446655440005', '/technology/guides', 1, 3),
('550e8400-e29b-41d4-a716-446655440054', 'API Documentation', 'เอกสาร API', 'API specifications and integration guides', 'ข้อกำหนด API และคู่มือการเชื่อมต่อ', '550e8400-e29b-41d4-a716-446655440005', '/technology/api', 1, 4);

-- Update document counts (will be 0 initially)
UPDATE categories SET document_count = 0;