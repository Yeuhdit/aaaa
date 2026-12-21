import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env';
import { User } from '../models/entities';
import { IUserRepository } from '../repositories/interfaces';
import { ConflictError, UnauthorizedError } from '../utils/AppError';

function toDto(user: User) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: user.role,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

export class AuthService {
  constructor(private users: IUserRepository) {}

  private signToken(user: User): string {
    const env = getEnv();
    return jwt.sign(
      { sub: user.id, role: user.role },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions
    );
  }

  async register(name: string, phone: string): Promise<{ user: ReturnType<typeof toDto>; token: string }> {
    const existing = await this.users.findByPhone(phone);
    if (existing) {
      throw new ConflictError('מספר הטלפון כבר רשום במערכת. נסו להתחבר.');
    }
    const user = await this.users.create({ name, phone });
    return { user: toDto(user), token: this.signToken(user) };
  }

  async login(phone: string): Promise<{ user: ReturnType<typeof toDto>; token: string }> {
    const user = await this.users.findByPhone(phone);
    if (!user) {
      throw new UnauthorizedError('מספר טלפון לא נמצא במערכת. הרשמו תחילה.');
    }
    return { user: toDto(user), token: this.signToken(user) };
  }

  async adminLogin(email: string, password: string): Promise<{ user: ReturnType<typeof toDto>; token: string }> {
    const user = await this.users.findByEmail(email);
    if (!user || user.role !== 'admin' || !user.email) {
      throw new UnauthorizedError('אימייל או סיסמה שגויים');
    }
    const full = await this.users.findById(user.id);
    if (!full || !full.passwordHash) {
      throw new UnauthorizedError('אימייל או סיסמה שגויים');
    }
    const valid = await bcrypt.compare(password, full.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('אימייל או סיסמה שגויים');
    }
    return { user: toDto(user), token: this.signToken(user) };
  }
}
