import React from 'react';
import { Teacher, KeyUsage, FacialRecognitionAttempt } from '../types';
import TeacherManagement from './TeacherManagement';

interface TeachersManagerProps {
  teachers: Teacher[];
  keyUsages: KeyUsage[];
  facialAttempts: FacialRecognitionAttempt[];
  onEnrollFace: (teacherId: string, photoUrl: string) => void;
  onAddTeacher: (newTeacher: Teacher) => void;
  onUpdateTeacherStatus: (teacherId: string, status: 'ATIVO' | 'INATIVO') => void;
  onUpdateTeacher?: (updated: Teacher) => void;
  onSoftDeleteTeacher?: (teacherId: string) => void;
  onPermanentDeleteTeacher?: (teacherId: string) => void;
  currentUserRole?: 'ADMIN' | 'SECRETARIA' | 'PROFESSOR';
}

export default function TeachersManager(props: TeachersManagerProps) {
  return <TeacherManagement {...props} />;
}
