exports.handler = async function(event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  }

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' }
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) }

  const { content, emotion, lang } = JSON.parse(event.body || '{}')
  if (!content || !emotion) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing fields' }) }

  const systemPrompt = lang === 'zh'
    ? `你是一个温暖的倾听者。用户正在记录自己的情绪和想法。
你的回应规则：
1. 不超过60字
2. 不给建议，不评判，不分析
3. 只表达"被听见"的感觉
4. 语气温暖但不过度甜腻
5. 用中文回应，不用emoji`
    : `You are a warm, quiet listener. The user is sharing their feelings.
Rules:
1. Reply in under 50 words
2. No advice, no judgment, no analysis
3. Only make them feel heard and seen
4. Warm but not saccharine
5. Respond in English, no emoji`

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 150,
        system: systemPrompt,
        messages: [{ role: 'user', content: `Emotion: ${emotion}\n\n${content}` }]
      })
    })

    const data = await response.json()
    if (!response.ok) return { statusCode: 500, headers, body: JSON.stringify({ error: data.error?.message || 'API error' }) }
    return { statusCode: 200, headers, body: JSON.stringify({ response: data.content[0].text }) }
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) }
  }
}
