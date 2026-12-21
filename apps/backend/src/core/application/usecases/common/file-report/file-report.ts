import { Inject, Injectable, Logger } from '@nestjs/common';
import { Report, ReportTarget } from '../../../../domain/report/report';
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
import {
  ADOPTION_REQUEST_DAO,
  AdoptionRequestDao,
} from '../../../dao/adoption-request.dao';
import { EMAIL_SERVICE, EmailService } from '../../../services/email.service';

export const MODERATION_INBOX = 'moderation@animavita.pet';

export type FileReportInput = {
  target: ReportTarget;
  reason: string;
  comment?: string;
};

type DescribedTarget = {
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
    @Inject(ADOPTION_REQUEST_DAO)
    private readonly adoptionRequestDao: AdoptionRequestDao,
    @Inject(EMAIL_SERVICE)
    private readonly emailService: EmailService,
  ) {}

  async execute(input: FileReportInput, reporterId: string) {
    const reporter = await this.userRepository.getById(reporterId);

    if (!reporter) {
      throw new NotFoundError('User not found');
    }

    const report = Report.create({
      reporterId,
      target: input.target,
      reason: input.reason,
      comment: input.comment,
    });

    const target =
      report.target.type === 'pet'
        ? await this.findReportablePet(reporter, report.target.id)
        : await this.findReportableUser(reporter, report.target.id);

    if (await this.reportRepository.exists(reporterId, report.target)) {
      throw new ConflictError('You have already reported this');
    }

    const { id } = await this.reportRepository.store(report);

    await this.notifyModeration(id, report, reporter, target);

    return { id };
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
      name: pet.name,
      lines: [
        `Target: Pet ${pet.name} (${pet.id})`,
        `Owner: ${owner ? describeUser(owner) : pet.ownerId}`,
      ],
    };
  }

  private async findReportableUser(
    reporter: User,
    userId: string,
  ): Promise<DescribedTarget> {
    const user = await this.userRepository.getById(userId);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (user.deleted) {
      throw new ForbiddenError('This user deleted their account');
    }

    if (!(await this.shareAnAdoptionRequest(reporter, userId))) {
      throw new ForbiddenError(
        'You can only report someone you have an adoption request with',
      );
    }

    return {
      name: user.name,
      lines: [`Target: User ${describeUser(user)}`],
    };
  }

  private async shareAnAdoptionRequest(reporter: User, otherUserId: string) {
    if (reporter.isAdopter) {
      const requests = await this.adoptionRequestDao.getByAdopter(reporter.id);
      return requests.some((request) => request.pet.owner.id === otherUserId);
    }

    if (reporter.isOwner) {
      const requests = await this.adoptionRequestDao.getByOwner(reporter.id);
      return requests.some((request) => request.adopter.id === otherUserId);
    }

    return false;
  }

  private async notifyModeration(
    reportId: string,
    report: Report,
    reporter: User,
    target: DescribedTarget,
  ) {
    const kind = report.target.type === 'pet' ? 'Pet' : 'User';

    try {
      await this.emailService.send({
        to: MODERATION_INBOX,
        subject: `[Report] ${report.reason} — ${kind} ${target.name}`,
        text: [
          `Report: ${reportId}`,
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
        `Report ${reportId} was saved but the moderation email failed`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
