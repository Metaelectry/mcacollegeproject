export interface QuestionResponse {
  question: string;
  options: string[];
  correct_answer: string;
  difficulty: number;
  explanation: string;
}

export type QuizStatus = 'idle' | 'loading' | 'submitting' | 'error';

export interface Quiz {
  id: string;
  title: string;
  description: string | null;
  created_by: string;
  is_adaptive: boolean;
  created_at: string;
}

export interface Attempt {
  id: string;
  user_id: string;
  quiz_id: string;
  score: number;
  current_difficulty: number;
  status: 'in_progress' | 'completed';
  started_at: string;
  completed_at: string | null;
  quizzes?: {
    title: string;
  };
}

export interface QuizResponse {
  id: string;
  attempt_id: string;
  question_text: string;
  selected_answer: string;
  correct_answer: string;
  is_correct: boolean;
  difficulty_at_time: number;
  response_time_ms: number | null;
  explanation?: string;
  created_at: string;
}

export interface QuizState {
  status: QuizStatus;
  currentQuestion: QuestionResponse | null;
  buffer: QuestionResponse[];
  responses: QuizResponse[];
  error: string | null;
}
