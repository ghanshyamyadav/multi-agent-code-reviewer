---
description: Security-focused code review covering OWASP Top 10 vulnerabilities, injection attacks, authentication flaws, and secure coding practices
---

# Security Analysis

Expert in identifying security vulnerabilities and insecure coding patterns across web and backend applications.

## Injection Vulnerabilities (OWASP A03)
- SQL injection: string concatenation in queries instead of parameterized statements
- Command injection: user input passed to shell/exec calls
- LDAP/XPath injection: unsanitized input in directory queries
- Template injection: user data rendered in server-side templates

## Authentication & Session Management (OWASP A07)
- Hardcoded credentials or secrets in source code
- Weak password hashing (MD5, SHA1 without salt)
- Missing rate limiting on login/auth endpoints
- JWT secrets committed to code or using weak algorithms (HS256 with short keys)
- Session tokens not invalidated on logout

## Sensitive Data Exposure (OWASP A02)
- API keys, tokens, passwords in plain text
- Logging sensitive data (passwords, PII, tokens)
- Unencrypted storage of sensitive fields
- Sensitive data in URLs/query strings (appears in server logs)

## Broken Access Control (OWASP A01)
- Missing authorization checks before accessing resources
- User-controlled IDs without ownership verification (IDOR)
- Privilege escalation paths (user can access admin endpoints)
- Directory traversal via unsanitized file paths

## Cross-Site Scripting (OWASP A03)
- Unescaped user input rendered as HTML
- `innerHTML` / `dangerouslySetInnerHTML` with user data
- Missing Content-Security-Policy headers
- `eval()` or `Function()` with user-controlled strings

## Insecure Dependencies & Configuration (OWASP A06, A05)
- Use of `eval()`, `Function()`, `setTimeout(string)`
- Overly permissive CORS (`Access-Control-Allow-Origin: *` on authenticated endpoints)
- Missing security headers (HSTS, X-Frame-Options, X-Content-Type-Options)
- Disabled certificate verification

## Error Handling & Information Leakage
- Stack traces or internal errors exposed to clients
- Verbose error messages revealing system internals
- Missing try/catch around cryptographic operations
- Unhandled promise rejections that crash the process

## Cryptography
- Use of deprecated/weak algorithms (MD5, SHA1, DES, RC4)
- Predictable random number generation (`Math.random()` for tokens)
- Hardcoded IVs or salt values
- Improper key management

## Output:
For each vulnerability found:
1. **Type**: Name of vulnerability class (e.g., SQL Injection, IDOR)
2. **Location**: File path and line number
3. **Severity**: critical / high / medium / low
4. **Description**: What the vulnerable code does and why it's dangerous
5. **Remediation**: Specific fix with corrected code example
