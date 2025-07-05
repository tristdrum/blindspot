# Gmail Profile Picture Setup Guide

This guide explains how to display your brand logo/profile picture in Gmail and other email clients using BIMI (Brand Indicators for Message Identification).

## Current Situation: Zoho Mail (Non-Trademarked Logo)

For Zoho Mail users without a trademark, you'll need to use the **CMC (Common Mark Certificate)** route, which became available in October 2024.

### Steps for CMC Implementation:

1. **Set up DMARC** (Required first)
   - Add DMARC record to your DNS with enforcement policy
   - Example: `v=DMARC1; p=quarantine; rua=mailto:dmarc-reports@yourdomain.com`
   - Wait 48 hours for propagation

2. **Prepare your logo**
   - Format: SVG Tiny 1.2
   - Minimum size: 96x96 pixels
   - Maximum file size: 32KB
   - Must have solid background color
   - Square aspect ratio required

3. **Purchase CMC Certificate**
   - Cost: ~$1,000-1,500 per year
   - Providers: DigiCert, Entrust, or other approved vendors
   - Vetting process: 3-5 business days
   - No trademark required (unlike VMC)

4. **Create BIMI DNS Record**
   - Add TXT record at `default._bimi.yourdomain.com`
   - Format: `v=BIMI1; l=https://yourdomain.com/logo.svg; a=https://yourdomain.com/certificate.pem`

5. **Test Implementation**
   - Use BIMI Inspector tool
   - Send test emails to Gmail
   - Logo should appear within 24-48 hours

## Alternative Routes

### 1. Google Workspace Accounts
**Easiest option if you use Google Workspace**
- Simply add profile picture in Google Admin Console
- No certificates or BIMI needed
- Instant display in Gmail
- Limited to Google services only

### 2. Trademarked Logos (VMC Route)
**For organizations with registered trademarks**
- Cost: ~$1,000-1,500 per year
- Requires verified trademark registration
- Displays with blue checkmark in Gmail
- More complex vetting process (5-10 days)
- Same technical requirements as CMC

### 3. Other Email Providers

#### Microsoft 365
- Uses similar BIMI standard
- Supports both VMC and CMC
- Implementation identical to Gmail

#### Yahoo Mail
- Full BIMI support since 2021
- No certificate required (currently)
- Just needs DMARC + BIMI record

#### Apple Mail
- Supports BIMI on iOS 16+ and macOS 13+
- Works with both VMC and CMC
- No checkmark display

## Cost Comparison

| Route | Annual Cost | Setup Time | Requirements |
|-------|------------|------------|--------------|
| Google Workspace Profile | $0 | Immediate | Google Workspace account |
| BIMI with CMC | ~$1,200 | 1-2 weeks | DMARC, no trademark needed |
| BIMI with VMC | ~$1,500 | 2-3 weeks | DMARC + registered trademark |
| Yahoo (BIMI only) | $0 | 48 hours | DMARC only |

## Technical Requirements Summary

1. **DNS Access**: You need ability to add TXT records
2. **DMARC Policy**: Must be p=quarantine or p=reject
3. **SPF & DKIM**: Must be properly configured
4. **Logo Hosting**: HTTPS URL for SVG file
5. **Certificate Hosting**: HTTPS URL for PEM file (if using CMC/VMC)

## Timeline for Zoho + CMC

1. Day 1-2: Set up DMARC, SPF, DKIM
2. Day 3-4: Prepare logo, apply for CMC
3. Day 5-10: CMC vetting and issuance
4. Day 11: Configure BIMI DNS record
5. Day 12-14: Test and verify display

## Common Issues

- **Logo not showing**: Check DMARC compliance (must have good reputation)
- **Wrong size**: Ensure SVG is exactly square and properly formatted
- **Certificate errors**: Verify HTTPS and proper PEM format
- **DNS propagation**: Allow 48-72 hours for changes

## Resources

- [BIMI Group Official Site](https://bimigroup.org/)
- [Google's BIMI Documentation](https://support.google.com/a/answer/10911320)
- [BIMI Inspector Tool](https://bimigroup.org/bimi-generator/)
- [DigiCert CMC](https://www.digicert.com/bimi)
- [Entrust CMC](https://www.entrust.com/digital-certificates/bimi)