'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';
import { generateDynamicQuestionAction } from '@/app/actions/generator';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, ArrowRight } from 'lucide-react';
import Navigation from '@/components/navigation';
import { QuestionResponse, Quiz, Attempt, QuizResponse } from '@/types/quiz';

export default function QuizEngine() {
  const { quizId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionResponse | null>(null);
  const [questionBuffer, setQuestionBuffer] = useState<QuestionResponse[]>([]);
  const [responses, setResponses] = useState<Partial<QuizResponse>[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const isFetchingRef = useRef(false);

  const fetchQuestion = useCallback(async (difficulty: number, history: any[], isPrefetch = false) => {
    if (isFetchingRef.current && isPrefetch) return null;
    
    if (isFetchingRef.current && !isPrefetch) {
      while (isFetchingRef.current) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      return null;
    }

    try {
      isFetchingRef.current = true;
      const topic = quiz?.title || "General Knowledge";
      const question = await generateDynamicQuestionAction(history, difficulty, topic);
      
      if (isPrefetch) {
        setQuestionBuffer(prev => [...prev, question]);
      }
      return question;
    } catch (err) {
      console.error("Failed to fetch question:", err);
      if (!isPrefetch) setError("Failed to load the next question. Please check your connection.");
      return null;
    } finally {
      isFetchingRef.current = false;
    }
  }, [quiz]);

  useEffect(() => {
    const triggerPrefetch = async () => {
      if (quiz && currentQuestion && questionBuffer.length === 0 && responses.length < 19) {
        await fetchQuestion(currentQuestion.difficulty, responses, true);
      }
    };
    triggerPrefetch();
  }, [quiz, currentQuestion, questionBuffer.length, responses, fetchQuestion]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/auth');
      return;
    }
    if (!quizId) return;

    const initializeSession = async () => {
      try {
        const { data: quizData } = await supabase.from('quizzes').select('*').eq('id', quizId).single();
        setQuiz(quizData);

        const { data: attemptData } = await supabase.from('attempts').insert({
          user_id: user.id,
          quiz_id: quizId,
          current_difficulty: 0.5,
          status: 'in_progress'
        }).select().single();
        
        setAttempt(attemptData);
        const firstQuestion = await fetchQuestion(0.5, []);
        if (firstQuestion) {
          setCurrentQuestion(firstQuestion);
          setStartTime(Date.now());
          setSelectedOption(null);
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Quiz initialization failed:", err);
        setError("Unable to start quiz session.");
      }
    };

    initializeSession();
  }, [user, authLoading, quizId, router, fetchQuestion]);

  const onOptionSelect = (option: string) => {
    if (isLoading || isSubmitting) return;
    setSelectedOption(option);
  };

  const onNextStep = async () => {
    if (!selectedOption || !currentQuestion || isSubmitting) return;
    if (!attempt) return setError("Session integrity lost.");

    setIsSubmitting(true);
    const timeSpent = Date.now() - startTime;
    const isCorrect = selectedOption === currentQuestion.correct_answer;

    try {
      const responseData = {
        attempt_id: attempt.id,
        question_text: currentQuestion.question,
        selected_answer: selectedOption,
        correct_answer: currentQuestion.correct_answer,
        is_correct: isCorrect,
        difficulty_at_time: currentQuestion.difficulty,
        response_time_ms: timeSpent,
        explanation: currentQuestion.explanation
      };

      const updatedResponses = [...responses, responseData];
      setResponses(updatedResponses);

      supabase.from('responses').insert(responseData).then(({ error: syncError }) => {
        if (syncError) console.error("Sync error:", syncError);
      });

      if (updatedResponses.length >= 20) {
        const finalScore = (updatedResponses.filter(r => r.is_correct).length / 20) * 100;
        await supabase.from('attempts').update({
          status: 'completed',
          score: finalScore,
          completed_at: new Date().toISOString()
        }).eq('id', attempt.id);
        
        router.push(`/quizzes/${quizId}/result?attemptId=${attempt.id}`);
      } else {
        let nextInQueue = null;

        if (questionBuffer.length > 0) {
          const newBuffer = [...questionBuffer];
          nextInQueue = newBuffer.shift() || null;
          setQuestionBuffer(newBuffer);
        } else {
          setIsLoading(true);
          nextInQueue = await fetchQuestion(currentQuestion.difficulty, updatedResponses);
        }

        if (nextInQueue) {
          setCurrentQuestion(nextInQueue);
          setStartTime(Date.now());
          setSelectedOption(null);
        }
      }
    } catch (err) {
      console.error("Step transition failed:", err);
      setError("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
      setIsLoading(false);
    }
  };

  // Render Logic
  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md bg-white p-10 rounded-[2rem] shadow-2xl text-center border border-rose-100">
          <h2 className="text-2xl font-black text-rose-600 mb-4">Connection Error</h2>
          <p className="text-slate-500 mb-8 leading-relaxed">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="w-full bg-slate-900 text-white rounded-2xl py-4 font-bold hover:bg-slate-800 transition-all"
          >
            Reconnect
          </button>
        </div>
      </div>
    );
  }

  if (isLoading && !currentQuestion) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
          <p className="font-bold text-slate-400 animate-pulse">Loading Question...</p>
        </div>
      </div>
    );
  }

  const getDifficultyTheme = (diff: number) => {
    if (diff > 0.6) return 'bg-rose-50 text-rose-600 border-rose-100';
    if (diff > 0.3) return 'bg-amber-50 text-amber-600 border-amber-100';
    return 'bg-emerald-50 text-emerald-600 border-emerald-100';
  };

  return (
    <div className="flex bg-slate-50 min-h-screen font-sans antialiased">
      <Navigation />
      
      <main className="flex-1 md:ml-64 p-6 flex items-center justify-center">
        <div className="w-full max-w-2xl">
          <header className="mb-10 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200">
                <Activity className="h-7 w-7 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 leading-tight">{quiz?.title}</h2>
                <div className="flex items-center gap-2 mt-1">
                   <span className="text-xs font-bold text-slate-400">Question {responses.length + 1}/20</span>
                   <span className="h-1 w-1 rounded-full bg-slate-300" />
                   <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tighter border ${getDifficultyTheme(currentQuestion?.difficulty || 0)}`}>
                     {currentQuestion?.difficulty ? (currentQuestion.difficulty > 0.6 ? 'Advanced' : currentQuestion.difficulty > 0.3 ? 'Intermediate' : 'Beginner') : 'Loading'}
                   </span>
                </div>
              </div>
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion?.question}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="rounded-[2.5rem] bg-white p-10 shadow-2xl shadow-slate-200/40 border border-slate-100"
            >
              <h3 className="text-2xl md:text-3xl font-black text-slate-900 leading-[1.2] mb-10">
                {currentQuestion?.question}
              </h3>

              <div className="grid gap-4">
                {currentQuestion?.options.map((option) => (
                  <motion.button
                    key={option}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    disabled={isLoading || isSubmitting}
                    onClick={() => onOptionSelect(option)}
                    className={`group w-full text-left p-6 rounded-3xl border-2 transition-all flex justify-between items-center ${
                      selectedOption === option 
                        ? 'border-indigo-600 bg-indigo-50/30 text-indigo-700 shadow-inner' 
                        : 'border-slate-50 hover:border-indigo-100 hover:bg-slate-50/50 text-slate-600'
                    }`}
                  >
                    <span className="text-lg font-bold">{option}</span>
                    <div className={`h-6 w-6 rounded-full border-2 transition-all flex items-center justify-center ${
                      selectedOption === option ? 'bg-indigo-600 border-indigo-600' : 'border-slate-200 group-hover:border-indigo-300'
                    }`}>
                      {selectedOption === option && <div className="h-2 w-2 rounded-full bg-white" />}
                    </div>
                  </motion.button>
                ))}
              </div>

              <footer className="mt-12">
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={!selectedOption || isSubmitting}
                  onClick={onNextStep}
                  className="w-full rounded-[1.5rem] bg-indigo-600 py-5 text-lg font-black text-white shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-40 disabled:grayscale flex items-center justify-center gap-3"
                >
                  {isSubmitting ? (
                    <div className="h-6 w-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      {responses.length + 1 >= 20 ? 'Finalize Quiz' : 'Continue Journey'}
                      <ArrowRight className="h-6 w-6" />
                    </>
                  )}
                </motion.button>
              </footer>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
