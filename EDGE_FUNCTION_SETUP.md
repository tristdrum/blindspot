# edge function setup for ai review

this guide explains how to deploy and configure the ai review edge function for secure api key management.

## local development

1. **install supabase cli** (if not already installed):
```bash
brew install supabase/tap/supabase
```

2. **link your project**:
```bash
supabase link --project-ref your-project-ref
```

3. **set secrets for local development**:
```bash
# set openai api key (primary)
supabase secrets set OPENAI_API_KEY=your-openai-api-key

# set together ai key (fallback)
supabase secrets set TOGETHER_API_KEY=your-together-api-key
```

4. **serve functions locally**:
```bash
supabase functions serve
```

## production deployment

### option 1: using supabase cli

1. **deploy the function**:
```bash
supabase functions deploy review-feedback
```

2. **set production secrets**:
```bash
# set openai api key (primary)
supabase secrets set OPENAI_API_KEY=your-openai-api-key

# set together ai key (fallback)
supabase secrets set TOGETHER_API_KEY=your-together-api-key
```

### option 2: using supabase dashboard

1. navigate to your project in the supabase dashboard
2. go to **edge functions** in the sidebar
3. click **deploy function** and upload the `review-feedback` folder
4. go to **settings** → **edge functions**
5. add the following secrets:
   - `OPENAI_API_KEY`: your openai api key
   - `TOGETHER_API_KEY`: your together ai api key (fallback)

## vercel deployment notes

since you're using vercel for the frontend, the edge function runs separately on supabase's infrastructure. no additional vercel configuration is needed - the frontend will automatically call the supabase edge function through the supabase client.

## testing the deployment

after deployment, test the function:

```bash
# test with curl
curl -X POST https://your-project-ref.supabase.co/functions/v1/review-feedback \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-anon-key" \
  -d '{"content": "You are really smart but you doubt yourself"}'
```

## api key priority

1. **primary**: openai gpt-4o-mini (faster, more cost-effective)
2. **fallback**: together ai llama-3.3-70b (if openai fails)
3. **final fallback**: generic approval message (if both fail)

## monitoring

- check function logs in supabase dashboard under **edge functions** → **logs**
- monitor usage and errors to ensure the fallback mechanism works correctly

## security benefits

- api keys are never exposed to the frontend
- keys are securely stored in supabase secrets
- automatic rate limiting through supabase
- cors headers configured for your domain