# domain configuration for blindspot.ltd

## prerequisites
- domain `blindspot.ltd` registered with a domain registrar
- vercel account with the blindspot project deployed
- access to domain dns settings

## setup steps

### 1. add domain to vercel

1. go to your vercel dashboard
2. select the blindspot project
3. navigate to settings > domains
4. click "add domain"
5. enter `blindspot.ltd` and click add
6. vercel will provide dns configuration instructions

### 2. configure dns records

#### option a: using vercel nameservers (recommended)
1. in your domain registrar's dns settings
2. change nameservers to vercel's:
   - `ns1.vercel-dns.com`
   - `ns2.vercel-dns.com`
3. wait for dns propagation (can take up to 48 hours)

#### option b: using cname/a records
1. keep your existing nameservers
2. add the following records:
   - **a record**: `@` pointing to `76.76.21.21`
   - **cname record**: `www` pointing to `cname.vercel-dns.com`

### 3. verify configuration

1. vercel will automatically provision ssl certificates
2. check domain status in vercel dashboard
3. test the domain:
   - `https://blindspot.ltd` should load your app
   - `https://www.blindspot.ltd` should redirect to apex domain

### 4. post-deployment checklist

- [ ] verify ssl certificate is active (green padlock)
- [ ] test og images at `/api/og?nickname=test`
- [ ] check robots.txt at `https://blindspot.ltd/robots.txt`
- [ ] verify sitemap at `https://blindspot.ltd/sitemap.xml`
- [ ] test feedback links with different nicknames
- [ ] confirm social sharing previews work correctly

### 5. monitoring

- use vercel analytics to monitor traffic
- check google search console after deployment
- submit sitemap to google search console for indexing

## troubleshooting

### domain not resolving
- check dns propagation status at `whatsmydns.net`
- verify nameservers or a/cname records are correct
- wait up to 48 hours for full propagation

### ssl certificate issues
- vercel automatically provisions let's encrypt certificates
- if issues persist, remove and re-add domain in vercel

### og images not working
- ensure vercel edge function is deployed
- check api route at `/api/og`
- verify `@vercel/og` package is installed