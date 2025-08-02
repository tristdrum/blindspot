import { ImageResponse } from '@vercel/og'

export const config = {
  runtime: 'edge',
}

export default function handler(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const nickname = searchParams.get('nickname') || 'someone'

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(to bottom right, #111827, #000000, #18181b)',
            position: 'relative',
          }}
        >
          {/* subtle gradient overlay for depth */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.4) 100%)',
            }}
          />
          
          {/* blindspot logo/branding */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: 40,
              position: 'relative',
            }}
          >
            {/* eye icon simplified */}
            <svg
              width="60"
              height="60"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ marginRight: 20 }}
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span
              style={{
                fontSize: 48,
                color: 'white',
                fontWeight: 300,
                letterSpacing: '-0.02em',
              }}
            >
              blindspot
            </span>
          </div>

          {/* main message */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              position: 'relative',
            }}
          >
            <div
              style={{
                fontSize: 40,
                color: '#9ca3af',
                marginBottom: 10,
              }}
            >
              show truth in love to
            </div>
            <div
              style={{
                fontSize: 56,
                color: '#60a5fa',
                fontWeight: 400,
                letterSpacing: '-0.02em',
              }}
            >
              {nickname}
            </div>
          </div>

          {/* bottom tagline */}
          <div
            style={{
              position: 'absolute',
              bottom: 60,
              fontSize: 24,
              color: '#6b7280',
              letterSpacing: '-0.01em',
            }}
          >
            anonymous feedback for personal growth
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    )
  } catch (e) {
    console.log(`${e instanceof Error ? e.message : 'unknown error'}`)
    return new Response(`failed to generate the image`, {
      status: 500,
    })
  }
}