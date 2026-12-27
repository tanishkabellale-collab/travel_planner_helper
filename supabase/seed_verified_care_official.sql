-- ============================================================================
-- Official Multi-State Seed Script: Verified Care Facilities (60 Hospitals, 6 States)
-- ============================================================================
-- Prerequisites:
--   1. Migration 005 (202612250005_verified_care_schema_and_rls.sql)
--   2. Migration 010 (202612270003_verified_care_official_multistate.sql)
--
-- Data Integrity Rules:
--   - Uses IDs 1001..1060 so existing synthetic demo clinics (1..N) are untouched.
--   - 100% idempotent via ON CONFLICT (slug) DO UPDATE with safety guard:
--       WHERE care_facilities.is_synthetic = false AND care_facilities.is_demo = false
--   - Does NOT insert ANY rows into care_doctors, care_fees, care_availability,
--     care_verifications, or care_reviews (ZERO fake doctors, fees, slots, or ratings).
--   - contact_phone and emergency_available remain NULL unless confirmed directly
--     from an official primary directory.
--   - Coordinates are reference points gathered via web lookup (Wikipedia /
--     GeoNames / Mapcarta) solely to satisfy NOT NULL schema constraints — NOT
--     certified government GIS survey coordinates.
--   - Verified date: 2026-12-27.
-- ============================================================================

insert into public.care_facilities (
  id,
  slug,
  name,
  area,
  city,
  state,
  district,
  address,
  latitude,
  longitude,
  facility_type,
  ownership_type,
  contact_phone,
  emergency_available,
  official_website,
  source_name,
  source_url,
  source_type,
  verified_at,
  data_status,
  is_synthetic,
  is_demo,
  is_published
)
values
  -- ===================== MAHARASHTRA (10, ALL MAJOR REGIONS) =====================
  (1001, 'official-aiims-nagpur-mh', 'AIIMS Nagpur', 'MIHAN', 'Nagpur', 'maharashtra', 'Nagpur', 'MIHAN, Nagpur, Maharashtra', 21.0386, 79.0238, 'aiims', 'autonomous_govt', null, null, 'https://aiimsnagpur.edu.in/', 'AIIMS Nagpur Official Website', 'https://aiimsnagpur.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1002, 'official-kem-hospital-mumbai-mh', 'Seth G.S. Medical College & KEM Hospital', 'Parel', 'Mumbai', 'maharashtra', 'Mumbai City', 'Acharya Donde Marg, Parel, Mumbai, Maharashtra', 19.0017, 72.8418, 'medical_college_hospital', 'municipal', null, null, 'https://www.kem.edu/', 'KEM Hospital Official Website (BMC)', 'https://www.kem.edu/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1003, 'official-jj-hospital-mumbai-mh', 'Grant GMC & Sir J.J. Hospital', 'Byculla', 'Mumbai', 'maharashtra', 'Mumbai City', 'J.J. Marg, Byculla, Mumbai, Maharashtra', 18.9639, 72.8335, 'medical_college_hospital', 'government', null, null, 'https://gmcjjh.edu.in/', 'Grant GMC & Sir J.J. Hospital Official Website', 'https://gmcjjh.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1004, 'official-nair-hospital-mumbai-mh', 'TNMC & B.Y.L. Nair Charitable Hospital', 'Mumbai Central', 'Mumbai', 'maharashtra', 'Mumbai City', 'Dr. A.L. Nair Road, Mumbai Central, Mumbai, Maharashtra', 18.9742, 72.8219, 'medical_college_hospital', 'municipal', null, null, 'https://tnmcnair.edu.in/', 'TNMC & Nair Hospital Official Website (BMC)', 'https://tnmcnair.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1005, 'official-sassoon-hospital-pune-mh', 'B.J. GMC & Sassoon General Hospital', 'Somwar Peth', 'Pune', 'maharashtra', 'Pune', 'Jayprakash Narayan Road, Pune, Maharashtra', 18.5257, 73.8719, 'medical_college_hospital', 'government', null, null, 'https://pune.gov.in/', 'District Pune Official Portal (Govt. of Maharashtra)', 'https://pune.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1006, 'official-ycmh-pimpri-mh', 'PCMC PGI & Y.C.M. Hospital', 'Pimpri', 'Pimpri-Chinchwad', 'maharashtra', 'Pune', 'Sant Tukaram Nagar, Pimpri, Pimpri-Chinchwad, Maharashtra', 18.6181, 73.8011, 'medical_college_hospital', 'municipal', null, null, 'https://www.ycmhpgi.org/', 'YCMH PGI Official Website (PCMC)', 'https://www.ycmhpgi.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1007, 'official-gmc-nagpur-mh', 'Government Medical College & Hospital, Nagpur', 'Hanuman Nagar', 'Nagpur', 'maharashtra', 'Nagpur', 'Medical Square, Hanuman Nagar, Nagpur, Maharashtra', 21.1549, 79.0935, 'medical_college_hospital', 'government', null, null, 'https://gmcnagpur.org/', 'GMC Nagpur Official Website', 'https://gmcnagpur.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1008, 'official-gmch-sambhajinagar-mh', 'Government Medical College & Hospital, Chhatrapati Sambhajinagar', 'Panchakki Road', 'Chhatrapati Sambhajinagar', 'maharashtra', 'Chhatrapati Sambhajinagar', 'Ghati, Chhatrapati Sambhajinagar, Maharashtra', 19.8890, 75.3220, 'medical_college_hospital', 'government', null, null, 'http://www.gmcaurangabad.com/', 'GMCH Chhatrapati Sambhajinagar Official Website', 'http://www.gmcaurangabad.com/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1009, 'official-civil-hospital-nashik-mh', 'District Civil Hospital, Nashik', 'Trimbak Road', 'Nashik', 'maharashtra', 'Nashik', 'Trimbak Road, Nashik, Maharashtra', 19.9973, 73.7910, 'district_hospital', 'government', null, null, 'https://nashik.gov.in/', 'Nashik District Administration Portal', 'https://nashik.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1010, 'official-cpr-hospital-kolhapur-mh', 'RCSM GMC & CPR Hospital, Kolhapur', 'Bhau Singhji Road', 'Kolhapur', 'maharashtra', 'Kolhapur', 'Dasara Chowk, Bhau Singhji Road, Kolhapur, Maharashtra', 16.6700, 74.2349, 'medical_college_hospital', 'government', null, null, 'https://rcsmgmc.ac.in/', 'RCSM GMC & CPR Hospital Official Website', 'https://rcsmgmc.ac.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),

  -- ===================== ASSAM (10, ALL MAJOR REGIONS) =====================
  (1011, 'official-aiims-guwahati-as', 'AIIMS Guwahati', 'Changsari', 'Guwahati', 'assam', 'Kamrup', 'Changsari, Guwahati, Assam', 26.2523, 91.6956, 'aiims', 'autonomous_govt', null, null, 'https://aiimsguwahati.ac.in/', 'AIIMS Guwahati Official Website', 'https://aiimsguwahati.ac.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1012, 'official-gmch-guwahati-as', 'Gauhati Medical College & Hospital', 'Bhangagarh', 'Guwahati', 'assam', 'Kamrup Metropolitan', 'Bhangagarh, Guwahati, Assam', 26.1601, 91.7680, 'medical_college_hospital', 'government', null, null, 'https://gmch.assam.gov.in/', 'GMCH Guwahati Official Portal (Govt. of Assam)', 'https://gmch.assam.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1013, 'official-amch-dibrugarh-as', 'Assam Medical College & Hospital, Dibrugarh', 'Borbari', 'Dibrugarh', 'assam', 'Dibrugarh', 'Borbari, Dibrugarh, Assam', 27.4870, 94.9442, 'medical_college_hospital', 'government', null, null, 'https://amch-dibrugarh.assam.gov.in/', 'AMCH Dibrugarh Official Portal', 'https://amch-dibrugarh.assam.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1014, 'official-smch-silchar-as', 'Silchar Medical College & Hospital', 'Ghungoor', 'Silchar', 'assam', 'Cachar', 'Ghungoor, Silchar, Assam', 24.8667, 92.7667, 'medical_college_hospital', 'government', null, null, 'https://www.smcassam.org/', 'SMCH Silchar Official Website', 'https://www.smcassam.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1015, 'official-jmch-jorhat-as', 'Jorhat Medical College & Hospital', 'Barbheta', 'Jorhat', 'assam', 'Jorhat', 'Barbheta, Jorhat, Assam', 26.7413, 94.1971, 'medical_college_hospital', 'government', null, null, 'https://jorhatmch.assam.gov.in/', 'JMCH Jorhat Official Portal', 'https://jorhatmch.assam.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1016, 'official-tmch-tezpur-as', 'Tezpur Medical College & Hospital', 'Bihaguri', 'Tezpur', 'assam', 'Sonitpur', 'Bihaguri, Tezpur, Assam', 26.6528, 92.8150, 'medical_college_hospital', 'government', null, null, 'https://tezpurmch.assam.gov.in/', 'TMCH Tezpur Official Portal', 'https://tezpurmch.assam.gov.in/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1017, 'official-faamch-barpeta-as', 'Fakhruddin Ali Ahmed Medical College & Hospital', 'Jotikaon', 'Barpeta', 'assam', 'Barpeta', 'Jania Road, Jotikaon, Barpeta, Assam', 26.3353, 91.0065, 'medical_college_hospital', 'government', null, null, 'https://faamchbarpeta.co.in/', 'FAAMCH Barpeta Official Website', 'https://faamchbarpeta.co.in/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1018, 'official-dmch-diphu-as', 'Diphu Medical College & Hospital', 'Baghmari', 'Diphu', 'assam', 'Karbi Anglong', 'Baghmari, Diphu, Karbi Anglong, Assam', 25.8365, 93.4303, 'medical_college_hospital', 'government', null, null, 'https://diphumedicalcollege.in/', 'DMCH Diphu Official Website', 'https://diphumedicalcollege.in/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1019, 'official-lmch-lakhimpur-as', 'Lakhimpur Medical College & Hospital', 'Chowkham', 'North Lakhimpur', 'assam', 'Lakhimpur', 'Chowkham, North Lakhimpur, Assam', 27.2676, 94.1074, 'medical_college_hospital', 'government', null, null, 'https://lmchassam.org/', 'LMCH Lakhimpur Official Website', 'https://lmchassam.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1020, 'official-dmch-dhubri-as', 'Dhubri Medical College & Hospital', 'Jhagrarpar', 'Dhubri', 'assam', 'Dhubri', 'Jhagrarpar, Dhubri, Assam', 26.0210, 89.9840, 'medical_college_hospital', 'government', null, null, 'https://dhubrimedicalcollege.in/', 'Dhubri Medical College Official Website', 'https://dhubrimedicalcollege.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),

  -- ===================== UTTAR PRADESH (10, ALL MAJOR REGIONS) =====================
  (1021, 'official-aiims-raebareli-up', 'AIIMS Raebareli', 'Munshiganj', 'Raebareli', 'uttar-pradesh', 'Raebareli', 'Dalmau Road, Munshiganj, Raebareli, Uttar Pradesh', 26.1794, 81.2433, 'aiims', 'autonomous_govt', null, null, 'https://www.aiimsrbl.edu.in/', 'AIIMS Raebareli Official Website', 'https://www.aiimsrbl.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1022, 'official-aiims-gorakhpur-up', 'AIIMS Gorakhpur', 'Kunraghat', 'Gorakhpur', 'uttar-pradesh', 'Gorakhpur', 'Kunraghat, Gorakhpur, Uttar Pradesh', 26.7465, 83.4198, 'aiims', 'autonomous_govt', null, null, 'https://aiimsgorakhpur.edu.in/', 'AIIMS Gorakhpur Official Website', 'https://aiimsgorakhpur.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1023, 'official-kgmu-lucknow-up', 'King George''s Medical University (KGMU)', 'Chowk', 'Lucknow', 'uttar-pradesh', 'Lucknow', 'Shah Mina Road, Chowk, Lucknow, Uttar Pradesh', 26.8692, 80.9161, 'medical_college_hospital', 'government', null, null, 'https://www.kgmu.org/', 'KGMU Lucknow Official Website', 'https://www.kgmu.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1024, 'official-sgpgi-lucknow-up', 'SGPGIMS Lucknow', 'Raebareli Road', 'Lucknow', 'uttar-pradesh', 'Lucknow', 'Raebareli Road, Lucknow, Uttar Pradesh', 26.7463, 80.9360, 'specialty_hospital', 'government', null, null, 'https://www.sgpgims.org.in/', 'SGPGIMS Lucknow Official Website', 'https://www.sgpgims.org.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1025, 'official-ims-bhu-varanasi-up', 'IMS BHU & Sir Sunderlal Hospital', 'BHU Campus', 'Varanasi', 'uttar-pradesh', 'Varanasi', 'Banaras Hindu University, Varanasi, Uttar Pradesh', 25.2644, 82.9950, 'medical_college_hospital', 'autonomous_govt', null, null, 'https://www.bhu.ac.in/ims', 'IMS BHU Official Website', 'https://www.bhu.ac.in/ims', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1026, 'official-snmc-agra-up', 'S.N. Medical College, Agra', 'Moti Katra', 'Agra', 'uttar-pradesh', 'Agra', 'Moti Katra, Agra, Uttar Pradesh', 27.1869, 78.0064, 'medical_college_hospital', 'government', null, null, 'https://www.snmcagra.ac.in/', 'S.N. Medical College Agra Official Website', 'https://www.snmcagra.ac.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1027, 'official-mlnmc-prayagraj-up', 'MLN Medical College, Prayagraj', 'George Town', 'Prayagraj', 'uttar-pradesh', 'Prayagraj', 'George Town, Prayagraj, Uttar Pradesh', 25.4503, 81.8519, 'medical_college_hospital', 'government', null, null, 'https://mlnmc.edu.in/', 'MLN Medical College Prayagraj Official Website', 'https://mlnmc.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1028, 'official-gsvm-kanpur-up', 'GSVM Medical College, Kanpur', 'Swaroop Nagar', 'Kanpur', 'uttar-pradesh', 'Kanpur Nagar', 'Swaroop Nagar, Kanpur, Uttar Pradesh', 26.4810, 80.3075, 'medical_college_hospital', 'government', null, null, 'https://www.gsvmmedicalcollege.com/', 'GSVM Medical College Kanpur Official Website', 'https://www.gsvmmedicalcollege.com/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1029, 'official-llrm-meerut-up', 'LLRM Medical College, Meerut', 'Garh Road', 'Meerut', 'uttar-pradesh', 'Meerut', 'Garh Road, Meerut, Uttar Pradesh', 28.9602, 77.7507, 'medical_college_hospital', 'government', null, null, 'https://www.llrmmedicalcollege.edu.in/', 'LLRM Medical College Meerut Official Website', 'https://www.llrmmedicalcollege.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1030, 'official-mlbmc-jhansi-up', 'MLB Medical College, Jhansi', 'Kanpur Road', 'Jhansi', 'uttar-pradesh', 'Jhansi', 'Kanpur Road, Jhansi, Uttar Pradesh', 25.4590, 78.6159, 'medical_college_hospital', 'government', null, null, 'https://www.mlbmcj.in/', 'MLB Medical College Jhansi Official Website', 'https://www.mlbmcj.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),

  -- ===================== RAJASTHAN (10 DISTINCT CAMPUSES; IDs 1038 & 1039 replaced) =====================
  (1031, 'official-aiims-jodhpur-rj', 'AIIMS Jodhpur', 'Basni', 'Jodhpur', 'rajasthan', 'Jodhpur', 'Basni Industrial Area Phase-2, Jodhpur, Rajasthan', 26.23896, 73.00522, 'aiims', 'autonomous_govt', null, null, 'https://aiimsjodhpur.edu.in/', 'AIIMS Jodhpur Official Website', 'https://aiimsjodhpur.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1032, 'official-sms-jaipur-rj', 'SMS Hospital & Medical College, Jaipur', 'JLN Marg', 'Jaipur', 'rajasthan', 'Jaipur', 'JLN Marg, Jaipur, Rajasthan', 26.91962, 75.78781, 'medical_college_hospital', 'government', null, null, 'https://medicaleducation.rajasthan.gov.in/jaipur/index.asp', 'SMS Medical College Portal (Govt. of Rajasthan)', 'https://medicaleducation.rajasthan.gov.in/jaipur/index.asp', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1033, 'official-mbs-kota-rj', 'MBS Hospital, Kota', 'Nayapura', 'Kota', 'rajasthan', 'Kota', 'Nayapura, Kota, Rajasthan', 25.19834, 75.85700, 'medical_college_hospital', 'government', null, null, 'https://medicaleducation.rajasthan.gov.in/', 'Rajasthan Medical Education Department', 'https://medicaleducation.rajasthan.gov.in/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1034, 'official-pbm-bikaner-rj', 'PBM Hospital, Bikaner', 'PBM Campus', 'Bikaner', 'rajasthan', 'Bikaner', 'PBM Hospital Road, Bikaner, Rajasthan', 28.01136, 73.32739, 'medical_college_hospital', 'government', null, null, 'https://medicaleducation.rajasthan.gov.in/bikaner/', 'Rajasthan Medical Education — Bikaner', 'https://medicaleducation.rajasthan.gov.in/bikaner/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1035, 'official-mb-udaipur-rj', 'Maharana Bhupal Government Hospital, Udaipur', 'Chetak Circle', 'Udaipur', 'rajasthan', 'Udaipur', 'Chetak Circle, Udaipur, Rajasthan', 24.58540, 73.71250, 'medical_college_hospital', 'government', null, null, 'https://medicaleducation.rajasthan.gov.in/udaipur/', 'Rajasthan Medical Education — Udaipur', 'https://medicaleducation.rajasthan.gov.in/udaipur/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1036, 'official-jln-ajmer-rj', 'JLN Hospital, Ajmer', 'Kala Bagh', 'Ajmer', 'rajasthan', 'Ajmer', 'Kala Bagh, Ajmer, Rajasthan', 26.46827, 74.63528, 'medical_college_hospital', 'government', null, null, 'https://medicaleducation.rajasthan.gov.in/ajmer/', 'Rajasthan Medical Education — Ajmer', 'https://medicaleducation.rajasthan.gov.in/ajmer/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1037, 'official-mdm-jodhpur-rj', 'Mathura Das Mathur (MDM) Hospital, Jodhpur', 'Shastri Nagar', 'Jodhpur', 'rajasthan', 'Jodhpur', 'Shastri Nagar, Jodhpur, Rajasthan', 26.26490, 73.00885, 'medical_college_hospital', 'government', null, null, 'http://mdmjodhpur.com/', 'MDM Hospital Jodhpur Official Website', 'http://mdmjodhpur.com/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1038, 'official-rbm-bharatpur-rj', 'RBM Hospital & GMC Bharatpur', 'Rampura', 'Bharatpur', 'rajasthan', 'Bharatpur', 'NH-21, Rampura, Bharatpur, Rajasthan', 27.21520, 77.48570, 'medical_college_hospital', 'government', null, null, 'https://education.rajasthan.gov.in/content/raj/education/bharatpur-medical-college--bharatpur/en/home.html', 'GMC Bharatpur Portal (Govt. of Rajasthan)', 'https://education.rajasthan.gov.in/content/raj/education/bharatpur-medical-college--bharatpur/en/home.html', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1039, 'official-sk-hospital-sikar-rj', 'Shri Kalyan Govt. Medical College & Hospital, Sikar', 'Sanwali', 'Sikar', 'rajasthan', 'Sikar', 'Sikar, Rajasthan', 27.61270, 75.15050, 'medical_college_hospital', 'government', null, null, 'https://medicaleducation.rajasthan.gov.in/mcsikar/', 'GMC Sikar Portal (Govt. of Rajasthan)', 'https://medicaleducation.rajasthan.gov.in/mcsikar/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1040, 'official-jawahar-jaisalmer-rj', 'Shri Jawahir District Hospital, Jaisalmer', 'Gandhi Colony', 'Jaisalmer', 'rajasthan', 'Jaisalmer', 'Gandhi Colony, Jaisalmer, Rajasthan', 26.91789, 70.94572, 'district_hospital', 'government', null, null, 'http://www.rajswasthya.nic.in/', 'Dept. of Health, Govt. of Rajasthan', 'http://www.rajswasthya.nic.in/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),

  -- ===================== HIMACHAL PRADESH (10, ALL MAJOR REGIONS) =====================
  (1041, 'official-aiims-bilaspur-hp', 'AIIMS Bilaspur', 'Kothipura', 'Bilaspur', 'himachal-pradesh', 'Bilaspur', 'Kothipura, Bilaspur, Himachal Pradesh', 31.28496, 76.78292, 'aiims', 'autonomous_govt', null, null, 'https://www.aiimsbilaspur.edu.in/', 'AIIMS Bilaspur Official Website', 'https://www.aiimsbilaspur.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1042, 'official-igmc-shimla-hp', 'Indira Gandhi Medical College & Hospital (IGMC)', 'Lakkar Bazar', 'Shimla', 'himachal-pradesh', 'Shimla', 'Snowdon, Lakkar Bazar, Shimla, Himachal Pradesh', 31.10663, 77.18228, 'medical_college_hospital', 'government', null, null, 'https://www.igmcshimla.edu.in/', 'IGMC Shimla Official Website', 'https://www.igmcshimla.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1043, 'official-rpgmc-tanda-hp', 'Dr. RPGMC Tanda', 'Tanda', 'Kangra', 'himachal-pradesh', 'Kangra', 'Tanda, Kangra District, Himachal Pradesh', 32.09900, 76.29900, 'medical_college_hospital', 'government', null, null, 'https://rpgmc.ac.in/', 'Dr. RPGMC Tanda Official Website', 'https://rpgmc.ac.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1044, 'official-knh-shimla-hp', 'Kamla Nehru State Hospital (Mother & Child)', 'Chotta Shimla', 'Shimla', 'himachal-pradesh', 'Shimla', 'Chotta Shimla, Shimla, Himachal Pradesh', 31.1025, 77.1731, 'specialty_hospital', 'government', null, null, 'https://shimlamc.hp.gov.in/', 'Shimla Municipal / HP Health Reference', 'https://shimlamc.hp.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1045, 'official-slbsgmch-mandi-hp', 'SLBS Government Medical College & Hospital, Nerchowk', 'Nerchowk', 'Mandi', 'himachal-pradesh', 'Mandi', 'Nerchowk, Balh Valley, Mandi, Himachal Pradesh', 31.5480, 76.8950, 'medical_college_hospital', 'government', null, null, 'http://www.slbsgmchmandi.com/', 'SLBSGMCH Mandi Official Website', 'http://www.slbsgmchmandi.com/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1046, 'official-yspgmc-nahan-hp', 'Dr. Y.S. Parmar GMC, Nahan', 'Nahan', 'Nahan', 'himachal-pradesh', 'Sirmaur', 'Nahan, Sirmaur District, Himachal Pradesh', 30.5640, 77.2940, 'medical_college_hospital', 'government', null, null, 'https://amruhp.ac.in/', 'Atal Medical & Research University HP', 'https://amruhp.ac.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1047, 'official-rkgmc-hamirpur-hp', 'Dr. Radhakrishnan GMC, Hamirpur', 'Jol Sappar', 'Hamirpur', 'himachal-pradesh', 'Hamirpur', 'Jol Sappar, Hamirpur, Himachal Pradesh', 31.6842, 76.5212, 'medical_college_hospital', 'government', null, null, 'https://www.rgmchamirpur.org/', 'Dr. RKGMC Hamirpur Official Website', 'https://www.rgmchamirpur.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1048, 'official-jlngmc-chamba-hp', 'Pt. Jawaharlal Nehru GMC, Chamba', 'Chamba', 'Chamba', 'himachal-pradesh', 'Chamba', 'Chamba, Himachal Pradesh', 32.5570, 76.1250, 'medical_college_hospital', 'government', null, null, 'https://gmcchamba.edu.in/', 'Pt. JLNGMC Chamba Official Website', 'https://gmcchamba.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1049, 'official-regional-kullu-hp', 'Regional Hospital, Kullu', 'Dhalpur', 'Kullu', 'himachal-pradesh', 'Kullu', 'Dhalpur, Kullu, Himachal Pradesh', 31.95651, 77.11188, 'district_hospital', 'government', null, null, 'https://hpkullu.nic.in/', 'District Kullu Official NIC Portal', 'https://hpkullu.nic.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1050, 'official-regional-dharamshala-hp', 'Zonal Hospital, Dharamshala', 'Kachehri Road', 'Dharamshala', 'himachal-pradesh', 'Kangra', 'Kachehri Road, Dharamshala, Himachal Pradesh', 32.2190, 76.3234, 'district_hospital', 'government', null, null, 'https://hpkangra.nic.in/', 'District Kangra Official NIC Portal', 'https://hpkangra.nic.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),

  -- ===================== KERALA (10, ALL MAJOR REGIONS) =====================
  (1051, 'official-gmc-thiruvananthapuram-kl', 'Government Medical College, Thiruvananthapuram', 'Medical College PO', 'Thiruvananthapuram', 'kerala', 'Thiruvananthapuram', 'Ulloor, Thiruvananthapuram, Kerala', 8.5238, 76.9258, 'medical_college_hospital', 'government', null, null, 'https://tmc.kerala.gov.in/', 'GMC Thiruvananthapuram Official Portal', 'https://tmc.kerala.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1052, 'official-gmc-kottayam-kl', 'Government Medical College, Kottayam', 'Gandhinagar', 'Kottayam', 'kerala', 'Kottayam', 'Gandhinagar, Arpookara, Kottayam, Kerala', 9.6298, 76.5319, 'medical_college_hospital', 'government', null, null, 'https://kottayammedicalcollege.org/', 'GMC Kottayam Official Website', 'https://kottayammedicalcollege.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1053, 'official-gmc-kozhikode-kl', 'Government Medical College, Kozhikode', 'Medical College PO', 'Kozhikode', 'kerala', 'Kozhikode', 'Kozhikode, Kerala', 11.2773, 75.8384, 'medical_college_hospital', 'government', null, null, 'https://dme.kerala.gov.in/', 'Directorate of Medical Education, Kerala', 'https://dme.kerala.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1054, 'official-gmc-thrissur-kl', 'Government Medical College, Thrissur', 'Mulankunnathukavu', 'Thrissur', 'kerala', 'Thrissur', 'Mulankunnathukavu, Thrissur, Kerala', 10.6165, 76.1984, 'medical_college_hospital', 'government', null, null, 'https://gmctcr.kerala.gov.in/', 'GMC Thrissur Official Portal', 'https://gmctcr.kerala.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1055, 'official-gmc-ernakulam-kl', 'Government Medical College, Ernakulam', 'Kalamassery', 'Kochi', 'kerala', 'Ernakulam', 'HMT Colony, Kalamassery, Kochi, Kerala', 10.0524, 76.3556, 'medical_college_hospital', 'government', null, null, 'http://cmccochin.org/', 'GMC Ernakulam Official Website', 'http://cmccochin.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1056, 'official-gmc-alappuzha-kl', 'Government T.D. Medical College, Alappuzha', 'Vandanam', 'Alappuzha', 'kerala', 'Alappuzha', 'Vandanam, Alappuzha, Kerala', 9.4081, 76.3474, 'medical_college_hospital', 'government', null, null, 'http://www.tdmcalappuzha.org/', 'Govt. T.D. Medical College Alappuzha Website', 'http://www.tdmcalappuzha.org/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1057, 'official-gmc-kannur-kl', 'Government Medical College, Kannur', 'Pariyaram', 'Kannur', 'kerala', 'Kannur', 'Pariyaram, Kannur, Kerala', 12.0621, 75.3478, 'medical_college_hospital', 'government', null, null, 'https://www.gmckannur.ac.in/', 'GMC Kannur Official Website', 'https://www.gmckannur.ac.in/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1058, 'official-gmc-kollam-kl', 'Government Medical College, Kollam', 'Parippally', 'Kollam', 'kerala', 'Kollam', 'Parippally, Kollam, Kerala', 8.8108, 76.7492, 'medical_college_hospital', 'government', null, null, 'https://gmckollam.edu.in/', 'GMC Kollam Official Website', 'https://gmckollam.edu.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true),
  (1059, 'official-gmc-manjeri-kl', 'Government Medical College, Manjeri', 'Vakkethodi', 'Manjeri', 'kerala', 'Malappuram', 'Vakkethodi, Manjeri, Malappuram, Kerala', 11.1271, 76.1245, 'medical_college_hospital', 'government', null, null, 'https://gmcmanjeri.in/', 'GMC Manjeri Official Website', 'https://gmcmanjeri.in/', 'government', '2026-12-27T00:00:00Z', 'unverified', false, false, true),
  (1060, 'official-general-hospital-ernakulam-kl', 'General Hospital, Ernakulam', 'Hospital Road', 'Kochi', 'kerala', 'Ernakulam', 'Hospital Road, Ernakulam, Kochi, Kerala', 9.9868, 76.2804, 'district_hospital', 'government', null, null, 'https://dhs.kerala.gov.in/', 'Directorate of Health Services, Kerala', 'https://dhs.kerala.gov.in/', 'government', '2026-12-27T00:00:00Z', 'verified', false, false, true)
on conflict (slug) do update
  set name = excluded.name,
      area = excluded.area,
      city = excluded.city,
      state = excluded.state,
      district = excluded.district,
      address = excluded.address,
      latitude = excluded.latitude,
      longitude = excluded.longitude,
      facility_type = excluded.facility_type,
      ownership_type = excluded.ownership_type,
      contact_phone = null,
      emergency_available = null,
      official_website = excluded.official_website,
      source_name = excluded.source_name,
      source_url = excluded.source_url,
      source_type = 'government',
      verified_at = excluded.verified_at,
      data_status = excluded.data_status,
      is_synthetic = false,
      is_demo = false,
      is_published = true
  where care_facilities.is_synthetic = false
    and care_facilities.is_demo = false;

-- ZERO rows inserted into care_doctors, care_fees, care_availability,
-- care_verifications, or care_reviews.
