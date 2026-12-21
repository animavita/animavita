import { Injectable, NotFoundException } from '@nestjs/common';
import { UserResponse, UpdateUserRequest } from '@animavita/types';
import { UserRepository } from './repositories/user-repository.interface';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  findById(userId: string): Promise<UserResponse> {
    return this.userRepository.findById(userId);
  }

  findByEmail(email: string): Promise<UserResponse> {
    return this.userRepository.findByEmail(email);
  }

  async update(id: string, user: UpdateUserRequest): Promise<UserResponse> {
    const foundUser = await this.userRepository.findById(id);

    if (!foundUser) throw new NotFoundException("User doesn't exist");

    return this.userRepository.update(id, user);
  }
}
