// Typed errors of the pipeline. Each error says if a retry can help and what the customer sees.
import { Data } from 'effect';

const GENERIC = 'Something failed while we made your reel. You can try again.';

/** The URL is not allowed (SSRF filter) or is not a URL. A retry cannot help. */
export class UrlRefused extends Data.TaggedError('UrlRefused')<{ readonly reason: string }> {
  readonly retryable = false;
  get forCustomer() {
    return `We cannot open this URL (${this.reason}).`;
  }
  get message() {
    return `URL refused: ${this.reason}`;
  }
}

/** The photos, the clips or the brief of the user cannot be used. A retry cannot help: the user must change the files. */
export class MaterialsRejected extends Data.TaggedError('MaterialsRejected')<{ readonly reason: string }> {
  readonly retryable = false;
  get forCustomer() {
    return `We cannot use these files (${this.reason}).`;
  }
  get message() {
    return `Materials refused: ${this.reason}`;
  }
}

/** A gate of the skills said no: check_director_card.py or check_inputs.py. */
export class GateFailed extends Data.TaggedError('GateFailed')<{ readonly gate: 'director-card' | 'critique-inputs'; readonly output: string }> {
  readonly retryable = false;
  readonly forCustomer = GENERIC;
  get message() {
    return `Gate "${this.gate}" failed:\n${this.output}`;
  }
}

/** The final MP4 does not pass the delivery checks (size, frame rate, length, codec, audio). */
export class DeliveryFailed extends Data.TaggedError('DeliveryFailed')<{ readonly problems: ReadonlyArray<string> }> {
  readonly retryable = false;
  readonly forCustomer = GENERIC;
  get message() {
    return `Delivery check failed: ${this.problems.join('; ')}`;
  }
}

/** The job row does not hold what the stage needs (for example, no card choice). */
export class JobNotReady extends Data.TaggedError('JobNotReady')<{ readonly why: string }> {
  readonly retryable = false;
  readonly forCustomer = GENERIC;
  get message() {
    return `Job is not ready: ${this.why}`;
  }
}

/** Any other step that threw: browser, agent, render, script, database, storage. A retry can help. */
export class StepFailed extends Data.TaggedError('StepFailed')<{ readonly step: string; readonly cause: unknown }> {
  readonly retryable = true;
  readonly forCustomer = GENERIC;
  get message() {
    const c = this.cause;
    return `Step "${this.step}" failed: ${c instanceof Error ? c.message : String(c)}`;
  }
}

export type StageError = UrlRefused | MaterialsRejected | GateFailed | DeliveryFailed | JobNotReady | StepFailed;
