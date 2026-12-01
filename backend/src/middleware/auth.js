const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Token não informado.' });
  }

  const token = header.slice(7);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.empresa = {
      ...payload,
      role: payload.role === 'FUNCIONARIO' ? 'FUNCIONARIO' : 'DONO',
    };
    next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
}

function requireDono(req, res, next) {
  if (!req.empresa || req.empresa.role !== 'DONO') {
    return res.status(403).json({
      erro: 'Acesso restrito ao Dono da Empresa.',
    });
  }
  return next();
}

authMiddleware.requireDono = requireDono;

module.exports = authMiddleware;
