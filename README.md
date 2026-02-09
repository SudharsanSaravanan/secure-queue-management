
# Secure Digital Queue Token System for College Offices

A secure, lightweight web application developed as part of the **Foundations of Cyber Security Lab**.  
The system manages **digital queue tokens** for college offices, ensuring that **only authorized users** can generate, approve, verify, and complete service requests using strong security mechanisms.

---

##  Problem Statement

Traditional manual queue systems in college offices lead to:
- Long waiting times
- Token manipulation
- Unauthorized access
- Lack of accountability

This project provides a **secure digital alternative** using authentication, access control, encryption, hashing, digital signatures, and QR code encoding.

## Project Objective

- Allow students to request queue tokens digitally
- Ensure only **admin-approved tokens** are valid
- Enable faculty/staff to verify tokens securely using QR codes
- Demonstrate **core cybersecurity concepts** in a real-world scenario


## User Roles

### 1️⃣ Student
- Registers and logs in securely
- Requests a queue token for a college office
- Views token status (`Pending`, `Approved`, `Done`)
- Presents approved QR code when visiting the office

### 2️⃣ Admin
- Logs in using **Multi-Factor Authentication**
- Reviews and approves/rejects student tokens
- Digitally signs approved tokens
- Generates **secure QR codes** for approved tokens
- Audits all token activities

### 3️⃣ Faculty / Office Staff
- Logs in securely
- Scans **admin-approved QR codes**
- Verifies token authenticity
- Marks token status as **DONE** once the student utilizes the resource


## 🔄 System Workflow

1. Student logs in and requests a queue token  
2. Token status is set to **PENDING**
3. Admin reviews the request
4. Admin approves the token and:
   - Encrypts token data
   - Digitally signs the token
   - Generates a secure QR code
5. Student receives the **approved QR code**
6. Faculty scans the QR code when the student arrives
7. System verifies:
   - Decryption validity
   - Digital signature authenticity
8. Token status is updated to **DONE**


## Security Features Implemented

### Authentication
- Single-Factor: Username + Password
- Multi-Factor: Password + OTP (for Admin)
- Passwords stored using **salted hashing**

### Authorization (Access Control)
- Access Control List (ACL) enforced programmatically
- Role-based permissions for Student, Admin, and Faculty

### Encryption
- AES encryption for token data
- RSA used to protect AES session keys
- Only authorized roles can decrypt token information

### Hashing & Digital Signature
- Password hashing using bcrypt / PBKDF2
- Token integrity ensured using:
  - SHA-256 hashing
  - Digital signatures created by Admin
- Faculty verifies signature before accepting the token

### Encoding (QR Code)
- QR codes encode:
  - Encrypted token ID
  - Timestamp
  - Digital signature
- QR decoding performed during token verification


## Security Levels & Risks

- Fake token generation
- Token reuse
- Unauthorized QR access
- Privilege misuse

### Countermeasures
- Digital signatures prevent tampering
- Role-based access control
- Token status validation
- One-time token usage enforcement


## Possible Attacks Considered

- Brute-force login attacks
- Replay attacks using old QR codes
- Unauthorized role escalation

Each attack is mitigated using secure authentication, encryption, and strict access policies.


## Tech Stack

- **Frontend:** React / Vite
- **Backend:** Node.js + Express
- **Database:** MongoDB
- **Security Libraries:** bcrypt, crypto, jsonwebtoken
- **QR Code:** QR generation and scanning library
