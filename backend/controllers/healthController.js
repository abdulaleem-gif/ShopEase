// A technical readiness check, not an implemented ShopEase business feature.
function healthController(req, res) {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ status: 'ok', project: 'ShopEase' }));
}
module.exports = healthController;
