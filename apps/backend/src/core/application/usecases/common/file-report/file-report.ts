import { CreateReportRequest } from '@animavita/types';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Report } from '../../../../domain/report/report';
import { User } from '../../../../domain/user/user';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../../../domain/errors';
import ReportRepository, {
  REPORT_REPOSITORY,
} from '../../../repositories/report.repository';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import { EMAIL_SERVICE, EmailService } from '../../../services/email.service';

export const MODERATION_INBOX = 'moderation@animavita.pet';

type DescribedTarget = {
  id: string;
  name: string;
  lines: string[];
};

const describeUser = (user: User) =>
  `${user.name} (${user.id}) <${user.email ?? 'no email'}>`;

@Injectable()
export default class FileReport {
  private readonly logger = new Logger(FileReport.name);

  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: ReportRepository,
    @Inject(PET_REPOSITORY)
    private readonly petRepository: PetRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
    @Inject(EMAIL_SERVICE)
    private readonly emailService: EmailService,
  ) {}

  async execute(
    input: CreateReportRequest,
    reporterId: string,
  ): Promise<Report> {
    const reporter = await this.userRepository.getById(reporterId);

    if (!reporter) {
      throw new NotFoundError('User not found');
    }

    const target =
      input.target.type === 'pet'
        ? await this.findReportablePet(reporter, input.target.id)
        : await this.findReportableUser(input.target.id);

    const report = Report.create({
      reporterId: reporter.id,
      target: { type: input.target.type, id: target.id },
      reason: input.reason,
      comment: input.comment,
    });

    if (
      await this.reportRepository.getByReporterAndTarget(
        report.reporterId,
        report.target,
      )
    ) {
      throw new ConflictError('You have already reported this');
    }

    const stored = await this.reportRepository.store(report);

    void this.notifyModeration(stored, reporter, target);

    return stored;
  }

  private async findReportablePet(
    reporter: User,
    petId: string,
  ): Promise<DescribedTarget> {
    if (!reporter.isAdopter) {
      throw new ForbiddenError('Only adopters can report pets');
    }

    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    const owner = await this.userRepository.getById(pet.ownerId);

    return {
      id: pet.id,
      name: pet.name,
      lines: [
        `Target: Pet ${pet.name} (${pet.id})`,
        `Owner: ${owner ? describeUser(owner) : pet.ownerId}`,
      ],
    };
  }

  private async findReportableUser(userId: string): Promise<DescribedTarget> {
    const user = await this.userRepository.getById(userId);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (user.deleted) {
      throw new ForbiddenError('This user deleted their account');
    }

    return {
      id: user.id,
      name: user.name,
      lines: [`Target: User ${describeUser(user)}`],
    };
  }

  private async notifyModeration(
    report: Report,
    reporter: User,
    target: DescribedTarget,
  ) {
    const kind = report.target.type === 'pet' ? 'Pet' : 'User';
    const name = target.name.replace(/[\r\n]+/g, ' ');

    try {
      await this.emailService.send({
        to: MODERATION_INBOX,
        subject: `[Report] ${report.reason} — ${kind} ${name}`,
        text: [
          `Report: ${report.id}`,
          `Date: ${report.createdAt.toISOString()}`,
          `Reason: ${report.reason}`,
          `Comment: ${report.comment ?? '-'}`,
          '',
          `Reporter: ${describeUser(reporter)}`,
          ...target.lines,
        ].join('\n'),
      });
    } catch (error) {
      this.logger.error(
        `Report ${report.id} was saved but the moderation email failed`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
