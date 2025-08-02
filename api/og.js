import { ImageResponse } from '@vercel/og'

export default async function handler(request) {
  // Construct full URL from request
  const host = request.headers.host || request.headers['x-forwarded-host'] || 'localhost'
  const protocol = request.headers['x-forwarded-proto'] || 'https'
  const url = request.url.startsWith('http') 
    ? request.url 
    : `${protocol}://${host}${request.url}`
  
  const { searchParams } = new URL(url)
  const nickname = searchParams.get('nickname') || 'someone'

  const html = {
    type: 'div',
    props: {
      style: {
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(to bottom right, #111827, #000000, #18181b)',
        position: 'relative',
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.4) 100%)',
            },
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              marginBottom: 40,
              position: 'relative',
            },
            children: [
              {
                type: 'svg',
                props: {
                  width: '60',
                  height: '60',
                  viewBox: '0 0 24 24',
                  fill: 'none',
                  stroke: 'white',
                  strokeWidth: '2',
                  strokeLinecap: 'round',
                  strokeLinejoin: 'round',
                  style: { marginRight: 20 },
                  children: [
                    {
                      type: 'path',
                      props: {
                        d: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z',
                      },
                    },
                    {
                      type: 'circle',
                      props: {
                        cx: '12',
                        cy: '12',
                        r: '3',
                      },
                    },
                  ],
                },
              },
              {
                type: 'span',
                props: {
                  style: {
                    fontSize: 48,
                    color: 'white',
                    fontWeight: 300,
                    letterSpacing: '-0.02em',
                  },
                  children: 'blindspot',
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              position: 'relative',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: 40,
                    color: '#9ca3af',
                    marginBottom: 10,
                  },
                  children: 'show truth in love to',
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: 56,
                    color: '#60a5fa',
                    fontWeight: 400,
                    letterSpacing: '-0.02em',
                  },
                  children: nickname,
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              position: 'absolute',
              bottom: 60,
              fontSize: 24,
              color: '#6b7280',
              letterSpacing: '-0.01em',
            },
            children: 'anonymous feedback for personal growth',
          },
        },
      ],
    },
  }

  return new ImageResponse(html, {
    width: 1200,
    height: 630,
  })
}