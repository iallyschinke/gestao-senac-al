import { Teacher } from '../types';

export const SENAC_ACCESS_CODE_REGEX = /^senac\d{4,6}$/;
export const SENAC_ACCESS_CODE_MESSAGE = 'A senha/token deve seguir o padrão: senac + 4 a 6 números. Exemplo: senac1234.';

export function isValidSenacAccessCode(value: string): boolean {
  return SENAC_ACCESS_CODE_REGEX.test(value.trim());
}

export function isCompleteTeacherRegistration(teacher: Teacher): boolean {
  return Boolean(
    teacher &&
    teacher.name?.trim() &&
    teacher.email?.trim() &&
    teacher.registration?.trim() &&
    teacher.passwordOrAccessCode?.trim() &&
    teacher.phone?.trim() &&
    teacher.department?.trim() &&
    teacher.status === 'ATIVO' &&
    isValidSenacAccessCode(teacher.passwordOrAccessCode)
  );
}

export function normalizeText(value?: string): string {
  return (value || '').toLowerCase().trim();
}

export function isDuplicateTeacherData(
  teachers: Teacher[],
  data: Pick<Teacher, 'email' | 'registration'> & { passwordOrAccessCode?: string },
  currentTeacherId?: string
): boolean {
  const email = normalizeText(data.email);
  const registration = normalizeText(data.registration);
  const token = normalizeText(data.passwordOrAccessCode);

  return teachers.some((teacher) => {
    if (teacher.id === currentTeacherId) return false;
    // Cadastros permanentemente excluídos são removidos da lista. Esta checagem mantém
    // apenas ativos/inativos bloqueando duplicidade, conforme regra solicitada.
    if (teacher.status === 'EXCLUIDO') return false;

    return (
      normalizeText(teacher.email) === email ||
      normalizeText(teacher.registration) === registration ||
      (!!token && normalizeText(teacher.passwordOrAccessCode) === token)
    );
  });
}
