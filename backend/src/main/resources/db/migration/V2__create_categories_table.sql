CREATE TABLE categories (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL UNIQUE,
    name_en VARCHAR(255) NOT NULL,
    name_hi VARCHAR(255) NOT NULL,
    description_en TEXT,
    description_hi TEXT,
    icon VARCHAR(16),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

INSERT INTO categories (id, slug, name, name_en, name_hi, description_en, description_hi, icon) VALUES
('textiles', 'textiles', 'Textiles', 'Textiles', 'वस्त्र व हथकरघा', 'Handloom sarees, dupattas, and organic cotton weaves', 'हथकरघा साड़ियां, दुपट्टे और जैविक सूती वस्त्र', '🧵'),
('pottery', 'pottery', 'Pottery', 'Pottery', 'मिट्टी के बर्तन', 'Terracotta cookware, glazed vases, and decorative earthenware', 'टेराकोटा के बर्तन, फूलदान और सजावटी मिट्टी के शिल्प', '🏺'),
('woodwork', 'woodwork', 'Woodwork', 'Woodwork', 'काष्ठकला', 'Hand-carved sheesham and teak artifacts, boxes, and decor', 'शीशम और सागौन की नक्काशीदार वस्तुएं और बक्से', '🪵'),
('metalcraft', 'metalcraft', 'Metalcraft', 'Metalcraft', 'धातुकला', 'Dhokra tribal art, brass diyas, and copper vessels', 'ढोकरा जनजातीय कला, पीतल के दीये और तांबे के बर्तन', '🪔'),
('jewelry', 'jewelry', 'Jewelry', 'Jewelry', 'पारंपरिक आभूषण', 'Meenakari, beaded jewelry, and handcrafted silver ornaments', 'मीनाकारी, मोतियों के आभूषण और पारंपरिक हस्तनिर्मित गहने', '💎');
