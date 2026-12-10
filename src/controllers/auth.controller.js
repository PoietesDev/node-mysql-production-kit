const bcrypt = require('bcryptjs');
const db = require('../models');
const env = require('../config/env');
const { sha256 } = require('../utils/crypto');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} = require('../utils/jwt');

const issueTokenPair = async (user) => {
  const payload = { sub: user.id, email: user.email, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  const expiresAt = new Date(Date.now() + env.jwt.refreshExpiresDays * 86400 * 1000);
  await db.RefreshToken.create({
    userId: user.id,
    tokenHash: sha256(refreshToken),
    expiresAt
  });

  return { accessToken, refreshToken };
};

const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Name, valid email, and password (min 8 chars) are required.'
      });
    }

    const exists = await db.User.findOne({ where: { email: email.toLowerCase() } });
    if (exists) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const allowedRoles = ['admin', 'staff', 'user'];
    const assignedRole = allowedRoles.includes(role) ? role : 'user';
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await db.User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: assignedRole
    });

    const tokens = await issueTokenPair(user);
    return res.status(201).json({
      success: true,
      data: {
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        ...tokens
      }
    });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await db.User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const tokens = await issueTokenPair(user);
    return res.status(200).json({
      success: true,
      data: {
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        ...tokens
      }
    });
  } catch (err) {
    return next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'refreshToken is required.' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }

    const stored = await db.RefreshToken.findOne({
      where: { tokenHash: sha256(refreshToken) }
    });

    if (!stored || stored.revokedAt || new Date() > stored.expiresAt) {
      return res.status(401).json({ success: false, message: 'Refresh token revoked or expired.' });
    }

    await stored.update({ revokedAt: new Date() });

    const user = await db.User.findByPk(decoded.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists.' });
    }

    const tokens = await issueTokenPair(user);
    return res.status(200).json({ success: true, data: tokens });
  } catch (err) {
    return next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await db.RefreshToken.update(
        { revokedAt: new Date() },
        { where: { tokenHash: sha256(refreshToken) } }
      );
    }
    return res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.user.sub, {
      attributes: ['id', 'name', 'email', 'role', 'createdAt']
    });
    return res.status(200).json({ success: true, data: user });
  } catch (err) {
    return next(err);
  }
};

module.exports = { register, login, refresh, logout, me };