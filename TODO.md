# Blindspot – Detailed TODO

## 0. Launch deadline
- [ ] **App live to public by 29 June** (non-negotiable).

---

## 1. Sharing & Social UX
- [ ] Add copy-ready message + link:

      "I have blind spots—you see them, I don't.  
      Please help me grow by gently pointing one out.  
      15 seconds, completely anonymous, safe, and free."

- [x] Provide **"Copy message & link"** (primary), **"Copy link only"** (secondary), **"Open link"** (tertiary).
- [x] Social-sharing checklist: TikTok, Instagram, Facebook, WhatsApp, Twitter, LinkedIn. Tick each when shared.
- [x] Add native share option for mobile devices (appears at top of menu when on mobile).

---

## 2. Safety & Delivery Logic
- [ ] **Minimum unique senders** (eg. 3) before any thoughts are delivered.
- [ ] Show sender the live **count of existing thoughts** for that recipient.
- [ ] Global real-time counter: "X thoughts shared worldwide".

---

## 3. AI Review
- [ ] Swap current Together AI key to OpenRouter free model fallback list (env vars).
- [ ] Hard-limit to ≤ 45 calls / day to stay in free tier.
- [ ] Refine system prompt (brief, gentle, block hate-speech).
- [ ] Store `approved` flag & `ai_feedback` text in DB (optional).

---

## 4. Content & Messaging
- [ ] **Explanation section** on public form: anonymity, hate-speech vetting, "wounds from a friend", personal-growth heart.
- [ ] Founder story blurb on about page / footer.
- [ ] Insert proverb footer everywhere:  
      "Faithful are the wounds of a friend." — Prov 27:6

---

## 5. Notifications
- [ ] Email user when new thought becomes visible.
- [ ] Daily or weekly digest toggle (future).

---

## 6. Marketing Site
- [x] **Landing page** (`blindspot.ltd` root):
  - 2/3 width eye (right hand side) that follows cursor on desktop (mobile it just looks around).
  - the left 1/3 is in the dark but when the eye looks at the left of the screen it should reveal glittering gold text behind: "You cannot fix what you cannot see."
  - also in gold text, there should be a CTA "find your blindspots", small "Sign in".

---

## 7. Styling & Brand
- [ ] Switch to preferred font (specify in Tailwind config).
- [ ] Ensure consistent spacing / radii.
- [ ] Add **super-discrete GitHub logo** (links to repo) in footer.

---

## 8. Domain & SEO
- [ ] Point `blindspot.ltd` to deploy.
- [ ] Basic meta tags (title, description, social image).
- [ ] Sitemap.xml & robots.txt.

---

## 9. Misc Enhancements
- [ ] Enforce one personal link per user (lock table).
- [ ] Rate-limit anonymous POSTs (Supabase RLS + Edge Functions).
- [ ] Font-awesome / Lucide eye animation polish.
- [ ] Unit tests for lib functions (supabase, AI review).
- [x] change url schema to not be /feedback/ but /love/

- [ ] After you share your link a new thing should show (SUBTLE) on the dashbaord encouraging them for being BRAVE. 
- [ ] AND also saying that you'll receive an email when a new thought is shared.

- [ ] make design more subtle (less hard borders. think a bit of apples new liquid glass vibes (do web R&D on it before you omplement (NB if you are an AI AGENT, search the web bc it's a breand new way to deisgn )))

- [ ] add an install open on mobile (install PWA to home screen) KISS. discrete. 

- [ ] get a theme/design for the app. for light & dark mode. unified.

- [ ] no capital letters anywhere in the app. search and remvoe them all extensively. (not even in share sheets/messages/brand name/etc))


emails. send once a day. each thought get's marked if it's been read or not (and if it's been read, it's not sent again) Supabase edge function will be triggered by cron. we use resend (max 3000 emails per day) remember we only send sometimes a week or month affter people submit the thought (their preference, need to make sure we respect that)


- [ ] add sign in with apple & google.

- [ ] add ability to delete a thought

- [ ] add ability to delete your account

---

## 10. Post-Launch
- [ ] Private beta with closest friends & family.
- [ ] Gather feedback, patch critical UX bugs.
- [ ] Announce publicly on socials (use checklist).


- [ ] fallback to 4.1 nano from OpenAI if the first AI review call doesn/t return in 1 second.

- [ ] use this font:
Embed code in the <head> of your html

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@100..900&display=swap" rel="stylesheet">
Onest: CSS class for a variable style

// <weight>: Use a value from 100 to 900
// <uniquifier>: Use a unique and descriptive class name

.onest-<uniquifier> {
  font-family: "Onest", sans-serif;
  font-optical-sizing: auto;
  font-weight: <weight>;
  font-style: normal;
}




- [ ] blindspot for work
I only take one company a quarter, first come first serve.
professional pyscological counselling & help & training on how to seek & receive feedback. and personal growth etc
$10 000 once off, lifetime access.
pay a $1000 deposit to secure your spot.
show how many spots left 
"1 spot left this quarter", then, if it's 0, show "next spot open in October"

- [ ] ask Matt Budden if we can use a Stripe bank account to take the deposit



- [ ] don't call the together ai from the frontend. call it from the backend. (currently we're exposing the api key to all users - which is fine bc they don't have my credit card details). when I fix this i should cancel that api key and make a new one (before adding my credit card details lol)




- [ ] password reset flow.
- [ ] change email flow.

- [ ] export user data


- [ ] reset link


- [ ] performance review & optimisation.






























- [ ] show whether a rewrite was used or not to the receipient









- [ ] the drop down stays highlisted on mobile (the result of a tap...but it should not stay highlighted  )


- [ ] emails (get multiple resend accounts set-up (for each of the 3000 emails per day))


- [ ] feedback should come through in realtime to the dashboard.

- [ ] set-up do not pause supabase hack (free plan)

- [ ] refine magic link waiting for email screen

adjust feedback unique link to not be the user_id (feels risky...maybe make a new table called 'feedback_links' that has a user_id and a link_id -> only one link_id per user_id for now)



































































- [ ] some form of presence indicator for how many people are online.
- [ ] some form of live count for number of feedbacks shared, and 'faved'


eye on mobile use gyroscope to mimic movement?


- [ ] add SEO