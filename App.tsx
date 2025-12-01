
import React, { useState, useEffect } from 'react';
import { Section, Habit, DayInfo } from './types';
import { getWeekDays, generateId } from './utils';
import { PlusIcon, TrashIcon, PencilIcon, ChevronUpIcon, ChevronDownIcon, MoonIcon, SunIcon, CheckIcon } from './components/Icons';
import Dashboard from './components/Dashboard';
import Modal from './components/Modal';

// Simple Star Icon for goal completion
const StarIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
  </svg>
);

const App = () => {
  // State
  const [sections, setSections] = useState<Section[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [darkMode, setDarkMode] = useState(false);
  // Initialize lazily to ensure data is available on first render
  const [currentWeek, setCurrentWeek] = useState<DayInfo[]>(() => getWeekDays());

  // Modals State
  const [isHabitModalOpen, setIsHabitModalOpen] = useState(false);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  
  // Editing State
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [editingSection, setEditingSection] = useState<Section | null>(null);

  // Form States
  const [habitForm, setHabitForm] = useState({ title: '', sectionId: '', weeklyGoal: 1, color: '#3b82f6' });
  const [sectionForm, setSectionForm] = useState({ name: '' });

  // Init
  useEffect(() => {
    // Load from LocalStorage with error handling
    try {
      const savedSections = localStorage.getItem('sections');
      const savedHabits = localStorage.getItem('habits');
      const savedTheme = localStorage.getItem('theme');

      if (savedSections) {
        const parsed = JSON.parse(savedSections);
        if (Array.isArray(parsed)) setSections(parsed);
      }
      
      if (savedHabits) {
        const parsed = JSON.parse(savedHabits);
        if (Array.isArray(parsed)) setHabits(parsed);
      }

      if (savedTheme === 'dark') {
        setDarkMode(true);
        document.documentElement.classList.add('dark');
      }
    } catch (e) {
      console.error("Failed to load data from local storage", e);
    }
    
    // Refresh week days on mount just in case
    setCurrentWeek(getWeekDays());
  }, []);

  // Persistence
  useEffect(() => {
    localStorage.setItem('sections', JSON.stringify(sections));
  }, [sections]);

  useEffect(() => {
    localStorage.setItem('habits', JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Actions
  const toggleHabitDate = (habitId: string, dateStr: string) => {
    setHabits(prev => prev.map(h => {
      if (h.id !== habitId) return h;
      const isCompleted = h.completedDates.includes(dateStr);
      let newDates;
      if (isCompleted) {
        newDates = h.completedDates.filter(d => d !== dateStr);
      } else {
        newDates = [...h.completedDates, dateStr];
      }
      return { ...h, completedDates: newDates };
    }));
  };

  const deleteHabit = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذه العادة؟')) {
      setHabits(prev => prev.filter(h => h.id !== id));
    }
  };

  const moveHabit = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === habits.length - 1) return;
    
    const newHabits = [...habits];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    [newHabits[index], newHabits[targetIndex]] = [newHabits[targetIndex], newHabits[index]];
    setHabits(newHabits);
  };

  const saveHabit = () => {
    if (!habitForm.title || !habitForm.sectionId) {
      alert('الرجاء تعبئة الاسم واختيار القسم');
      return;
    }

    if (editingHabit) {
      setHabits(prev => prev.map(h => h.id === editingHabit.id ? { ...h, ...habitForm } : h));
    } else {
      setHabits(prev => [...prev, {
        id: generateId(),
        ...habitForm,
        completedDates: []
      }]);
    }
    setIsHabitModalOpen(false);
    resetHabitForm();
  };

  const saveSection = () => {
    if (!sectionForm.name) return;

    if (editingSection) {
      setSections(prev => prev.map(s => s.id === editingSection.id ? { ...s, ...sectionForm } : s));
    } else {
      setSections(prev => [...prev, { id: generateId(), ...sectionForm }]);
    }
    setIsSectionModalOpen(false);
    resetSectionForm();
  };

  const deleteSection = (id: string) => {
    if (confirm('سيتم حذف القسم والعادات المرتبطة به. هل أنت متأكد؟')) {
      setSections(prev => prev.filter(s => s.id !== id));
      setHabits(prev => prev.filter(h => h.sectionId !== id));
    }
  };

  const resetHabitForm = () => {
    setHabitForm({ title: '', sectionId: sections.length > 0 ? sections[0].id : '', weeklyGoal: 1, color: '#3b82f6' });
    setEditingHabit(null);
  };

  const resetSectionForm = () => {
    setSectionForm({ name: '' });
    setEditingSection(null);
  };

  const openHabitModal = (habit?: Habit) => {
    if (sections.length === 0) {
      alert('الرجاء إضافة قسم أولاً');
      return;
    }
    if (habit) {
      setEditingHabit(habit);
      setHabitForm({ title: habit.title, sectionId: habit.sectionId, weeklyGoal: habit.weeklyGoal, color: habit.color || '#3b82f6' });
    } else {
      resetHabitForm();
    }
    setIsHabitModalOpen(true);
  };

  const openSectionModal = (section?: Section) => {
    if (section) {
      setEditingSection(section);
      setSectionForm({ name: section.name });
    } else {
      resetSectionForm();
    }
    setIsSectionModalOpen(true);
  };

  const toggleDarkMode = () => setDarkMode(!darkMode);

  // Render Helpers
  const getSectionName = (id: string) => sections.find(s => s.id === id)?.name || '-';

  return (
    <div className="min-h-screen pb-20 md:pb-10 font-sans">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg">
                ع
             </div>
             <h1 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">متابع العادات</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors">
              {darkMode ? <SunIcon className="w-6 h-6" /> : <MoonIcon className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <Dashboard habits={habits} currentWeek={currentWeek} />

        {/* Actions Bar */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button onClick={() => openSectionModal()} className="flex items-center gap-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white px-4 py-2 rounded-lg transition-colors font-medium">
            <PlusIcon className="w-5 h-5" /> قسم جديد
          </button>
          <button onClick={() => openHabitModal()} className="flex items-center gap-2 bg-primary hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg shadow-blue-500/30 transition-all transform hover:-translate-y-0.5 font-medium">
            <PlusIcon className="w-5 h-5" /> عادة جديدة
          </button>
        </div>

        {/* Content */}
        {sections.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <PlusIcon className="w-10 h-10 text-blue-500" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">ابدأ بإضافة قسم جديد</h3>
            <p className="text-gray-500 dark:text-gray-400">نظم عاداتك في أقسام مثل: صحة، تعلم، عمل...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {sections.map(section => {
              const sectionHabits = habits.filter(h => h.sectionId === section.id);
              
              return (
                <div key={section.id} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                  <div className="bg-gray-50 dark:bg-gray-700/50 px-6 py-4 border-b dark:border-gray-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                      <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
                      {section.name}
                    </h2>
                    <div className="flex gap-1">
                      <button onClick={() => openSectionModal(section)} className="p-2 text-gray-400 hover:text-blue-500 transition-colors">
                        <PencilIcon className="w-5 h-5" />
                      </button>
                      <button onClick={() => deleteSection(section.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {sectionHabits.length === 0 ? (
                    <div className="p-8 text-center text-gray-400 dark:text-gray-500">
                      لا توجد عادات في هذا القسم بعد.
                    </div>
                  ) : (
                    <>
                      {/* Desktop Table View */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-right">
                          <thead>
                            <tr className="border-b dark:border-gray-700 text-gray-500 dark:text-gray-400 text-sm">
                              <th className="p-4 font-medium w-1/4">العادة</th>
                              {currentWeek.map(day => (
                                <th key={day.dateStr} className="p-4 font-medium text-center min-w-[60px]">
                                  <div className="flex flex-col items-center">
                                    <span className="text-xs opacity-70">{day.dayName}</span>
                                    <span className="font-bold">{day.dateStr.split('-')[2]}</span>
                                  </div>
                                </th>
                              ))}
                              <th className="p-4 font-medium text-center w-[100px]">الهدف</th>
                              <th className="p-4 font-medium text-center w-[100px]">التقدم</th>
                              <th className="p-4 font-medium text-center w-[120px]">إجراءات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y dark:divide-gray-700">
                            {sectionHabits.map((habit, idx) => {
                              const completionCount = habit.completedDates.filter(d => currentWeek.some(day => day.dateStr === d)).length;
                              const progress = Math.min(100, Math.round((completionCount / habit.weeklyGoal) * 100));
                              const isGoalMet = completionCount >= habit.weeklyGoal;
                              const habitColor = habit.color || '#3b82f6';

                              return (
                                <tr key={habit.id} className="group hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                  <td className="p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: habitColor }}></div>
                                        <span className="font-medium text-gray-900 dark:text-white">{habit.title}</span>
                                    </div>
                                  </td>
                                  {currentWeek.map(day => {
                                      const isChecked = habit.completedDates.includes(day.dateStr);
                                      return (
                                          <td key={day.dateStr} className="p-4 text-center">
                                              <div className="flex justify-center">
                                                  <input 
                                                      type="checkbox" 
                                                      checked={isChecked}
                                                      onChange={() => toggleHabitDate(habit.id, day.dateStr)}
                                                      style={{ accentColor: habitColor }}
                                                      className="w-6 h-6 rounded border-gray-300 focus:ring-offset-0 cursor-pointer transition-transform transform active:scale-95"
                                                  />
                                              </div>
                                          </td>
                                      )
                                  })}
                                  <td className="p-4 text-center">
                                    <div className="flex justify-center items-center gap-1 font-medium text-gray-600 dark:text-gray-300">
                                      {completionCount} / {habit.weeklyGoal}
                                      {isGoalMet && <StarIcon className="w-5 h-5 text-yellow-500 animate-success-pop" />}
                                    </div>
                                  </td>
                                  <td className="p-4 align-middle">
                                    <div className="flex items-center justify-center">
                                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2.5 overflow-hidden">
                                        <div 
                                          className={`h-2.5 rounded-full transition-all duration-500 ${isGoalMet ? 'animate-pulse' : ''}`} 
                                          style={{ width: `${progress}%`, backgroundColor: habitColor }}
                                        ></div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-4 text-center">
                                    <div className="flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button onClick={() => moveHabit(habits.indexOf(habit), 'up')} disabled={idx === 0} className="p-1.5 text-gray-400 hover:text-gray-600 disabled:opacity-30">
                                        <ChevronUpIcon className="w-5 h-5" />
                                      </button>
                                      <button onClick={() => moveHabit(habits.indexOf(habit), 'down')} disabled={idx === sectionHabits.length - 1} className="p-1.5 text-gray-400 hover:text-gray-600 disabled:opacity-30">
                                        <ChevronDownIcon className="w-5 h-5" />
                                      </button>
                                      <button onClick={() => openHabitModal(habit)} className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded">
                                        <PencilIcon className="w-4 h-4" />
                                      </button>
                                      <button onClick={() => deleteHabit(habit.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded">
                                        <TrashIcon className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Card View (Enhanced for Touch) */}
                      <div className="md:hidden space-y-4 p-4">
                        {sectionHabits.map((habit, idx) => {
                          const completionCount = habit.completedDates.filter(d => currentWeek.some(day => day.dateStr === d)).length;
                          const progress = Math.min(100, Math.round((completionCount / habit.weeklyGoal) * 100));
                          const isGoalMet = completionCount >= habit.weeklyGoal;
                          const habitColor = habit.color || '#3b82f6';

                          return (
                            <div key={habit.id} className="bg-gray-50 dark:bg-gray-700/30 p-5 rounded-2xl border border-gray-100 dark:border-gray-600 shadow-sm">
                              {/* Card Header */}
                              <div className="flex justify-between items-start mb-5">
                                <div className="flex items-center gap-3">
                                    <div className="w-4 h-4 rounded-full shadow-sm" style={{ backgroundColor: habitColor }}></div>
                                    <div>
                                      <h3 className="font-bold text-gray-900 dark:text-white text-lg">{habit.title}</h3>
                                      <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                        <span>الهدف: {habit.weeklyGoal}</span>
                                        {isGoalMet && <span className="text-yellow-500 flex items-center gap-0.5 font-bold px-1.5 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 rounded-full"><StarIcon className="w-3 h-3" /> تم الإنجاز</span>}
                                      </div>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                  <button onClick={() => openHabitModal(habit)} className="p-2 bg-white dark:bg-gray-600 text-blue-500 rounded-lg shadow-sm active:scale-95 transition-transform"><PencilIcon className="w-5 h-5" /></button>
                                  <button onClick={() => deleteHabit(habit.id)} className="p-2 bg-white dark:bg-gray-600 text-red-500 rounded-lg shadow-sm active:scale-95 transition-transform"><TrashIcon className="w-5 h-5" /></button>
                                </div>
                              </div>
                              
                              {/* Day Toggles - Touch Friendly */}
                              <div className="grid grid-cols-7 gap-2 mb-5">
                                {currentWeek.map(day => {
                                  const isChecked = habit.completedDates.includes(day.dateStr);
                                  return (
                                    <button 
                                      key={day.dateStr}
                                      onClick={() => toggleHabitDate(habit.id, day.dateStr)}
                                      className={`
                                        flex flex-col items-center justify-center aspect-[3/4] rounded-xl transition-all duration-200 
                                        ${isChecked ? 'text-white shadow-md scale-105 ring-2 ring-offset-1 dark:ring-offset-gray-800' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-600 hover:bg-gray-50'}
                                      `}
                                      style={{ 
                                        backgroundColor: isChecked ? habitColor : undefined,
                                        '--tw-ring-color': isChecked ? habitColor : 'transparent' 
                                      } as React.CSSProperties}
                                    >
                                      <span className="text-[10px] font-medium opacity-80 mb-1">{day.dayName.substring(0, 2)}</span>
                                      {isChecked ? (
                                         <CheckIcon className="w-5 h-5" />
                                      ) : (
                                         <span className="text-sm font-bold">{day.dateStr.split('-')[2]}</span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Progress & Move Controls */}
                              <div className="flex items-center gap-4">
                                <div className="flex-1">
                                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3">
                                    <div 
                                        className={`h-3 rounded-full transition-all duration-300 ${isGoalMet ? 'animate-pulse' : ''}`} 
                                        style={{ width: `${progress}%`, backgroundColor: habitColor }}
                                    ></div>
                                  </div>
                                </div>
                                <div className="flex gap-1">
                                  <button onClick={() => moveHabit(habits.indexOf(habit), 'up')} disabled={idx === 0} className="p-2 bg-white dark:bg-gray-600 rounded-lg shadow-sm disabled:opacity-40 active:scale-95 transition-transform"><ChevronUpIcon className="w-5 h-5" /></button>
                                  <button onClick={() => moveHabit(habits.indexOf(habit), 'down')} disabled={idx === sectionHabits.length - 1} className="p-2 bg-white dark:bg-gray-600 rounded-lg shadow-sm disabled:opacity-40 active:scale-95 transition-transform"><ChevronDownIcon className="w-5 h-5" /></button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Habit Modal */}
      <Modal isOpen={isHabitModalOpen} onClose={() => setIsHabitModalOpen(false)} title={editingHabit ? 'تعديل عادة' : 'إضافة عادة جديدة'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">اسم العادة</label>
            <input 
              type="text" 
              value={habitForm.title}
              onChange={e => setHabitForm({...habitForm, title: e.target.value})}
              className="w-full p-2 rounded-lg border dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="مثال: قراءة كتاب"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">القسم</label>
            <select 
              value={habitForm.sectionId}
              onChange={e => setHabitForm({...habitForm, sectionId: e.target.value})}
              className="w-full p-2 rounded-lg border dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {sections.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">الهدف الأسبوعي (أيام)</label>
                <input 
                  type="number" 
                  min="1" max="7"
                  value={habitForm.weeklyGoal}
                  onChange={e => setHabitForm({...habitForm, weeklyGoal: parseInt(e.target.value)})}
                  className="w-full p-2 rounded-lg border dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">لون العادة</label>
                <div className="flex items-center h-[42px] w-full p-1 rounded-lg border dark:border-gray-600 dark:bg-gray-700">
                    <input 
                        type="color"
                        value={habitForm.color}
                        onChange={e => setHabitForm({...habitForm, color: e.target.value})}
                        className="w-full h-full rounded cursor-pointer bg-transparent"
                        style={{ padding: 0, border: 'none' }}
                    />
                </div>
              </div>
          </div>
          <button 
            onClick={saveHabit}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors mt-4"
          >
            حفظ
          </button>
        </div>
      </Modal>

      {/* Section Modal */}
      <Modal isOpen={isSectionModalOpen} onClose={() => setIsSectionModalOpen(false)} title={editingSection ? 'تعديل قسم' : 'إضافة قسم جديد'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">اسم القسم</label>
            <input 
              type="text" 
              value={sectionForm.name}
              onChange={e => setSectionForm({...sectionForm, name: e.target.value})}
              className="w-full p-2 rounded-lg border dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="مثال: صحة، دراسة..."
            />
          </div>
          <button 
            onClick={saveSection}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors mt-4"
          >
            حفظ
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default App;
