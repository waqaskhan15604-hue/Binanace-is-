module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=8, stale-while-revalidate=15');
  try {
    const [infoResp, bookResp] = await Promise.all([
      fetch('https://api.binance.com/api/v3/exchangeInfo?permissions=SPOT'),
      fetch('https://api.binance.com/api/v3/ticker/bookTicker')
    ]);
    if (!infoResp.ok || !bookResp.ok) throw new Error('Binance public API unavailable');
    const info = await infoResp.json();
    const books = await bookResp.json();
    const active = new Set(info.symbols.filter(s => s.status === 'TRADING' && s.isSpotTradingAllowed).map(s => s.symbol));
    const map = {};
    for (const b of books) {
      if (!active.has(b.symbol)) continue;
      const bid = Number(b.bidPrice), ask = Number(b.askPrice);
      if (bid > 0 && ask > 0) map[b.symbol] = { bid, ask, bidQty: Number(b.bidQty), askQty: Number(b.askQty) };
    }
    res.status(200).json({ serverTime: Date.now(), symbols: map });
  } catch (e) {
    res.status(502).json({ error: e.message || 'Market data request failed' });
  }
};
