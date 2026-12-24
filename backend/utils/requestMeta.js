const getRequestMeta = (req) => {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = forwarded
    ? forwarded.split(",")[0].trim()
    : req.ip || req.socket?.remoteAddress || null;

  const userAgent = req.headers["user-agent"] || null;

  return { ip, userAgent };
};

module.exports = {
  getRequestMeta,
};