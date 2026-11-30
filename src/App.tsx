import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApplyScreen } from './components/ApplyScreen.tsx';
import { DiscoverScreen } from './components/DiscoverScreen.tsx';
import { Header } from './components/Header.tsx';
import { HomeScreen } from './components/HomeScreen.tsx';
import { InterviewPrivacyScreen } from './components/InterviewPrivacyScreen.tsx';
import { MyApplicationsScreen } from './components/MyApplicationsScreen.tsx';
import { ProfileScreen } from './components/ProfileScreen.tsx';
import rawDemoData from './data/demo.json';
import {
  SCRIPTED_DEMO_STEPS,
  type ScriptedDemoStep,
} from './services/demoPipeline.ts';
import {
  createEmptyProfile,
  profileExtractor,
} from './services/extractor.ts';
import { matchDemoOpportunities } from './services/matcher.ts';
import {
  defaultConsentState,
  deleteAllUserData,
  exportAllUserData,
  loadConsentState,
  loadRoadmapGoal,
  loadRoadmapTasks,
  loadSavedApplications,
  loadSavedProfile,
  saveApplicationsIfConsented,
  saveConsentState,
  saveProfileIfConsented,
  saveRoadmapGoal,
  saveRoadmapTasks,
} from './services/storageService.ts';
import type { SubmissionResult } from './services/submissionAdapter.ts';
import {
  INITIAL_GREETING,
  type PlaybackSpeed,
  speechProvider,
  ttsProvider,
} from './services/voiceService.ts';
import type {
  AppScreen,
  ConversationMessage,
  DemoOpportunity,
  OpportunityCategory,
  PrivacyConsentState,
  RoadmapGoalTrack,
  StudentProfile,
  SupportedLanguage,
  UserApplicationRecord,
} from './shared/types.ts';

const DEMO_OPPORTUNITIES = rawDemoData as DemoOpportunity[];

function nowLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState<AppScreen>('home');
  const [language, setLanguage] = useState<SupportedLanguage>('hi');
  const [consent, setConsent] = useState<PrivacyConsentState>(() =>
    loadConsentState(),
  );
  const [profile, setProfile] = useState<StudentProfile>(() =>
    loadSavedProfile(),
  );
  const [applications, setApplications] = useState<
    Record<string, UserApplicationRecord>
  >(() => loadSavedApplications());
  const [roadmapGoal, setRoadmapGoal] = useState<RoadmapGoalTrack>(() =>
    loadRoadmapGoal(),
  );
  const [roadmapTasks, setRoadmapTasks] = useState<Record<string, boolean>>(() =>
    loadRoadmapTasks(),
  );

  const [messages, setMessages] = useState<ConversationMessage[]>([
    {
      id: 'init-greeting',
      role: 'assistant',
      text: INITIAL_GREETING,
      language: 'hi',
      timestamp: nowLabel(),
    },
  ]);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [autoVoiceBlocked, setAutoVoiceBlocked] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [recognitionFailures, setRecognitionFailures] = useState(0);
  const [pendingReadback, setPendingReadback] = useState<string | null>(null);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [sensitiveWarning, setSensitiveWarning] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<
    OpportunityCategory | 'all'
  >('all');
  const [draftOpportunity, setDraftOpportunity] =
    useState<DemoOpportunity | null>(null);
  const [interviewOpportunity, setInterviewOpportunity] =
    useState<DemoOpportunity | null>(null);
  const [demoMode, setDemoMode] = useState(false);

  const allMatches = useMemo(
    () => matchDemoOpportunities(DEMO_OPPORTUNITIES, profile),
    [profile],
  );

  const filteredMatches = useMemo(
    () =>
      matchDemoOpportunities(
        DEMO_OPPORTUNITIES,
        profile,
        selectedCategory === 'all' ? undefined : [selectedCategory],
      ),
    [profile, selectedCategory],
  );

  const unconfirmedCount = useMemo(() => {
    const fields = [
      profile.qualification,
      profile.field,
      profile.location,
      profile.state,
      profile.age,
      profile.studyYear,
      profile.familyIncomeINR,
    ];
    return fields.filter((f) => f.value !== undefined && !f.confirmed).length;
  }, [profile]);

  const appendMessage = (
    role: 'user' | 'assistant',
    text: string,
    msgLang: SupportedLanguage,
  ) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role,
        text,
        language: msgLang,
        timestamp: nowLabel(),
      },
    ]);
  };

  const handleUpdateProfile = (next: StudentProfile) => {
    setProfile(next);
    saveProfileIfConsented(next, consent);
  };

  const handleSaveProfile = (profileToSave: StudentProfile) => {
    setProfile(profileToSave);
    return saveProfileIfConsented(profileToSave, consent);
  };

  const handleProcessUtterance = (
    utterance: string,
    confidence?: number,
    options?: { silentTTS?: boolean },
  ) => {
    const cleaned = utterance.trim();
    if (!cleaned) return;

    const extraction = profileExtractor.extract(
      cleaned,
      profile,
      confidence,
    );
    const detectedLang = extraction.detectedLanguage;
    setLanguage(detectedLang);
    appendMessage('user', cleaned, detectedLang);
    setLiveTranscript('');
    setVoiceError(null);
    setSensitiveWarning(extraction.sensitiveDataWarning);

    // Handle explicit Yes / Confirm during an active draft or readback
    if (extraction.intent === 'confirm_yes' && pendingReadback) {
      setPendingReadback(null);
      const confirmedProfile: StudentProfile = {
        ...profile,
        qualification: { ...profile.qualification, confirmed: Boolean(profile.qualification.value) },
        field: { ...profile.field, confirmed: Boolean(profile.field.value) },
        location: { ...profile.location, confirmed: Boolean(profile.location.value) },
        state: { ...profile.state, confirmed: Boolean(profile.state.value) },
        age: { ...profile.age, confirmed: profile.age.value !== undefined },
        familyIncomeINR: {
          ...profile.familyIncomeINR,
          confirmed:
            profile.familyIncomeINR.value !== undefined &&
            !profile.familyIncomeINR.misheardFlag,
        },
      };
      handleUpdateProfile(confirmedProfile);
      const reply =
        'Confirmed! Your profile is updated and matching opportunities are ready in Discover.';
      appendMessage('assistant', reply, detectedLang);
      if (!options?.silentTTS) {
        ttsProvider.speak(reply, detectedLang, setIsSpeaking);
      }
      return;
    }

    handleUpdateProfile(extraction.updatedProfile);

    if (
      extraction.updatedProfile.opportunityPreference.value &&
      extraction.updatedProfile.opportunityPreference.value.length === 1
    ) {
      setSelectedCategory(
        extraction.updatedProfile.opportunityPreference.value[0],
      );
    } else if (
      extraction.updatedProfile.opportunityPreference.value &&
      extraction.updatedProfile.opportunityPreference.value.length > 1
    ) {
      setSelectedCategory('all');
    }

    const updatedMatches = matchDemoOpportunities(
      DEMO_OPPORTUNITIES,
      extraction.updatedProfile,
    );

    // Handle voice "Apply karo"
    if (extraction.intent === 'apply') {
      const target =
        draftOpportunity ??
        updatedMatches.find((m) => m.opportunity.submissionMode === 'sandbox')
          ?.opportunity ??
        updatedMatches[0]?.opportunity ??
        DEMO_OPPORTUNITIES[0];
      setDraftOpportunity(target);
      setActiveScreen('apply');
      const reply = `Application draft prepared for ${target.title}. Please review the full readback on the Apply screen and tap Confirm Submission (or say Yes) to continue.`;
      appendMessage('assistant', reply, detectedLang);
      if (!options?.silentTTS) {
        ttsProvider.speak(reply, detectedLang, setIsSpeaking);
      }
      return;
    }

    // Build conversational reply with readback + missing question + match summary
    const matchedTotal = updatedMatches.filter(
      (m) => m.classification === 'Matched',
    ).length;
    const infoNeededTotal = updatedMatches.filter(
      (m) => m.classification === 'Information Needed',
    ).length;

    const misheardIncomeNote =
      extraction.updatedProfile.familyIncomeINR.misheardFlag ||
      (extraction.updatedProfile.familyIncomeINR.value !== undefined &&
        !extraction.updatedProfile.familyIncomeINR.confirmed)
        ? ' Note: Family income is marked Unconfirmed — please verify it.'
        : '';

    const replyParts = [
      extraction.readbackSummary,
      `Found ${matchedTotal} Matched and ${infoNeededTotal} Information Needed opportunities.${misheardIncomeNote}`,
    ];
    if (extraction.nextMissingQuestion) {
      replyParts.push(extraction.nextMissingQuestion);
    }

    const assistantText = replyParts.join('\n');
    setPendingReadback(extraction.readbackSummary);
    setPendingQuestion(extraction.nextMissingQuestion);
    appendMessage('assistant', assistantText, detectedLang);

    if (!options?.silentTTS) {
      ttsProvider.speak(assistantText, detectedLang, setIsSpeaking);
    }
  };

  const autoVoiceRef = useRef(autoVoice);
  const isSpeakingRef = useRef(isSpeaking);
  const isListeningRef = useRef(isListening);
  const activeScreenRef = useRef(activeScreen);
  const languageRef = useRef(language);
  const reconnectTimerRef = useRef<number | null>(null);

  autoVoiceRef.current = autoVoice;
  isSpeakingRef.current = isSpeaking;
  isListeningRef.current = isListening;
  activeScreenRef.current = activeScreen;
  languageRef.current = language;

  const processUtteranceRef = useRef(handleProcessUtterance);
  processUtteranceRef.current = handleProcessUtterance;

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const startListeningSession = useCallback(
    (silentNoSpeech: boolean) => {
      if (!speechProvider.isSupported()) return;
      if (isSpeakingRef.current || isListeningRef.current) return;
      if (activeScreenRef.current !== 'home') return;

      clearReconnectTimer();
      speechProvider.startListening(
        languageRef.current,
        {
          onStart: () => {
            isListeningRef.current = true;
            setIsListening(true);
            setAutoVoiceBlocked(false);
            setVoiceError(null);
          },
          onInterim: (transcript) => setLiveTranscript(transcript),
          onFinal: ({ transcript, confidence }) => {
            isListeningRef.current = false;
            setIsListening(false);
            setRecognitionFailures(0);
            setLiveTranscript(transcript);
            processUtteranceRef.current(transcript, confidence);
          },
          onError: (friendlyMessage, code, failureCount) => {
            isListeningRef.current = false;
            setIsListening(false);

            if (code === 'no-speech' && silentNoSpeech) {
              return;
            }

            if (
              (code === 'not-allowed' || code === 'service-not-allowed') &&
              silentNoSpeech
            ) {
              setAutoVoiceBlocked(true);
              return;
            }

            setRecognitionFailures(failureCount);
            if (friendlyMessage) {
              setVoiceError(friendlyMessage);
            }
            if (
              failureCount >= 2 ||
              code === 'not-allowed' ||
              code === 'service-not-allowed' ||
              code === 'audio-capture' ||
              code === 'unsupported'
            ) {
              setAutoVoice(false);
            }
          },
          onEnd: () => {
            isListeningRef.current = false;
            setIsListening(false);
            if (
              autoVoiceRef.current &&
              activeScreenRef.current === 'home' &&
              !isSpeakingRef.current
            ) {
              clearReconnectTimer();
              reconnectTimerRef.current = window.setTimeout(() => {
                if (
                  autoVoiceRef.current &&
                  activeScreenRef.current === 'home' &&
                  !isSpeakingRef.current &&
                  !isListeningRef.current
                ) {
                  startListeningSession(true);
                }
              }, 350);
            }
          },
        },
        { silentNoSpeech },
      );
    },
    [clearReconnectTimer],
  );

  // Hands-free auto-connect lifecycle: pauses during TTS, reconnects automatically after replies & on Home screen
  useEffect(() => {
    clearReconnectTimer();

    if (activeScreen !== 'home' || !autoVoice || !speechProvider.isSupported()) {
      if (isListeningRef.current) {
        speechProvider.stopListening();
        isListeningRef.current = false;
        setIsListening(false);
      }
      return;
    }

    if (isSpeaking) {
      if (isListeningRef.current) {
        speechProvider.stopListening();
        isListeningRef.current = false;
        setIsListening(false);
      }
      return;
    }

    if (!isListening && !autoVoiceBlocked) {
      reconnectTimerRef.current = window.setTimeout(() => {
        startListeningSession(true);
      }, 350);
    }

    return () => {
      clearReconnectTimer();
    };
  }, [
    activeScreen,
    autoVoice,
    autoVoiceBlocked,
    isSpeaking,
    isListening,
    clearReconnectTimer,
    startListeningSession,
  ]);

  // If browser blocked initial mic start prior to user gesture, connect automatically on first tap/key anywhere on Home
  useEffect(() => {
    if (!autoVoiceBlocked || !autoVoice || activeScreen !== 'home') return;
    const unlockOnGesture = () => {
      setAutoVoiceBlocked(false);
      startListeningSession(true);
    };
    window.addEventListener('pointerdown', unlockOnGesture, { once: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, [autoVoiceBlocked, autoVoice, activeScreen, startListeningSession]);

  const handleToggleListening = () => {
    clearReconnectTimer();
    if (isListening) {
      setAutoVoice(false);
      speechProvider.stopListening();
      isListeningRef.current = false;
      setIsListening(false);
      return;
    }

    setAutoVoice(true);
    setAutoVoiceBlocked(false);
    setVoiceError(null);
    speechProvider.resetFailures();
    setRecognitionFailures(0);
    startListeningSession(false);
  };

  const handleToggleAutoVoice = () => {
    clearReconnectTimer();
    if (autoVoice) {
      setAutoVoice(false);
      setAutoVoiceBlocked(false);
      speechProvider.stopListening();
      isListeningRef.current = false;
      setIsListening(false);
    } else {
      setAutoVoice(true);
      setAutoVoiceBlocked(false);
      setVoiceError(null);
      speechProvider.resetFailures();
      setRecognitionFailures(0);
      if (!isSpeaking) {
        startListeningSession(false);
      }
    }
  };

  const handleConfirmReadback = (accepted: boolean) => {
    if (accepted) {
      const next: StudentProfile = {
        ...profile,
        qualification: { ...profile.qualification, confirmed: Boolean(profile.qualification.value) },
        field: { ...profile.field, confirmed: Boolean(profile.field.value) },
        location: { ...profile.location, confirmed: Boolean(profile.location.value) },
        state: { ...profile.state, confirmed: Boolean(profile.state.value) },
        age: { ...profile.age, confirmed: profile.age.value !== undefined },
        studyYear: { ...profile.studyYear, confirmed: Boolean(profile.studyYear.value) },
        familyIncomeINR: {
          ...profile.familyIncomeINR,
          confirmed:
            profile.familyIncomeINR.value !== undefined &&
            !profile.familyIncomeINR.misheardFlag,
        },
        opportunityPreference: {
          ...profile.opportunityPreference,
          confirmed: (profile.opportunityPreference.value?.length ?? 0) > 0,
        },
        stipendPreference: {
          ...profile.stipendPreference,
          confirmed: Boolean(profile.stipendPreference.value),
        },
      };
      handleUpdateProfile(next);
      setPendingReadback(null);
      setActiveScreen('discover');
    } else {
      setPendingReadback(null);
      setActiveScreen('profile');
    }
  };

  const handleRunDemoStep = (step: ScriptedDemoStep) => {
    setDemoMode(true);
    handleProcessUtterance(step.utterance, step.simulatedConfidence);
  };

  const handleRunAllDemoSteps = () => {
    setDemoMode(true);
    let runningProfile = createEmptyProfile();
    const newMsgs: ConversationMessage[] = [
      {
        id: 'demo-start',
        role: 'assistant',
        text: INITIAL_GREETING,
        language: 'hi',
        timestamp: nowLabel(),
      },
    ];

    let lastDraftOpp: DemoOpportunity | null = null;
    for (const step of SCRIPTED_DEMO_STEPS) {
      const ex = profileExtractor.extract(
        step.utterance,
        runningProfile,
        step.simulatedConfidence,
      );
      runningProfile = ex.updatedProfile;
      newMsgs.push({
        id: `demo-u-${step.step}`,
        role: 'user',
        text: `[Demo ${step.step}] ${step.utterance}`,
        language: ex.detectedLanguage,
        timestamp: nowLabel(),
      });
      if (ex.intent === 'apply') {
        const matches = matchDemoOpportunities(DEMO_OPPORTUNITIES, runningProfile);
        lastDraftOpp =
          matches.find((m) => m.opportunity.submissionMode === 'sandbox')
            ?.opportunity ?? DEMO_OPPORTUNITIES[0];
        newMsgs.push({
          id: `demo-a-${step.step}`,
          role: 'assistant',
          text: `Application draft ready for ${lastDraftOpp.title}. Tap Apply tab to review readback & confirm.`,
          language: ex.detectedLanguage,
          timestamp: nowLabel(),
        });
      } else {
        newMsgs.push({
          id: `demo-a-${step.step}`,
          role: 'assistant',
          text: `${ex.readbackSummary}${ex.nextMissingQuestion ? `\n${ex.nextMissingQuestion}` : ''}`,
          language: ex.detectedLanguage,
          timestamp: nowLabel(),
        });
      }
    }

    setProfile(runningProfile);
    saveProfileIfConsented(runningProfile, consent);
    setMessages(newMsgs);
    if (lastDraftOpp) {
      setDraftOpportunity(lastDraftOpp);
    }
    setPendingReadback(
      'Demo pipeline completed Steps 1–5. Review Draft in Apply or matches in Discover.',
    );
  };

  const handleDemoExternalRedirect = () => {
    const extOpp =
      DEMO_OPPORTUNITIES.find((o) => o.submissionMode === 'external') ??
      DEMO_OPPORTUNITIES[1];
    setDraftOpportunity(extOpp);
    setActiveScreen('apply');
  };

  const handleToggleSaveOpportunity = (opp: DemoOpportunity) => {
    const next = { ...applications };
    if (next[opp.id]) {
      delete next[opp.id];
    } else {
      next[opp.id] = {
        opportunityId: opp.id,
        checkedDocs: [],
        updatedAt: new Date().toISOString(),
      };
    }
    setApplications(next);
    saveApplicationsIfConsented(next, consent, profile);
  };

  const handleSubmissionConfirmed = (
    opp: DemoOpportunity,
    result: SubmissionResult,
  ) => {
    const existing = applications[opp.id];
    const next: Record<string, UserApplicationRecord> = {
      ...applications,
      [opp.id]: {
        opportunityId: opp.id,
        userEnteredStatus: 'Sandbox Application Recorded',
        updatedAt: result.submittedAt,
        checkedDocs: existing?.checkedDocs ?? [],
        sandboxReceiptId: result.sandboxReceiptId,
      },
    };
    setApplications(next);
    saveApplicationsIfConsented(next, consent, profile);
  };

  const handleUpdateApplicationStatus = (
    opportunityId: string,
    statusText: string,
  ) => {
    const existing = applications[opportunityId];
    if (!existing) return;
    const next: Record<string, UserApplicationRecord> = {
      ...applications,
      [opportunityId]: {
        ...existing,
        userEnteredStatus: statusText || undefined,
        updatedAt: new Date().toISOString(),
      },
    };
    setApplications(next);
    saveApplicationsIfConsented(next, consent, profile);
  };

  const handleToggleDocument = (opportunityId: string, docName: string) => {
    const existing = applications[opportunityId];
    if (!existing) return;
    const checked = existing.checkedDocs.includes(docName)
      ? existing.checkedDocs.filter((d) => d !== docName)
      : [...existing.checkedDocs, docName];
    const next: Record<string, UserApplicationRecord> = {
      ...applications,
      [opportunityId]: {
        ...existing,
        checkedDocs: checked,
        updatedAt: new Date().toISOString(),
      },
    };
    setApplications(next);
    saveApplicationsIfConsented(next, consent, profile);
  };

  const handleRemoveApplication = (opportunityId: string) => {
    const next = { ...applications };
    delete next[opportunityId];
    setApplications(next);
    saveApplicationsIfConsented(next, consent, profile);
  };

  const handleUpdateConsent = (nextConsent: PrivacyConsentState) => {
    setConsent(nextConsent);
    saveConsentState(nextConsent);
    if (nextConsent.consentGiven) {
      saveProfileIfConsented(profile, nextConsent);
      saveApplicationsIfConsented(applications, nextConsent, profile);
      saveRoadmapTasks(roadmapTasks, nextConsent, profile);
      saveRoadmapGoal(roadmapGoal, nextConsent, profile);
    }
  };

  const handleDeleteAllData = () => {
    deleteAllUserData();
    setConsent(defaultConsentState());
    setProfile(createEmptyProfile());
    setApplications({});
    setRoadmapTasks({});
    setRoadmapGoal('auto');
    setPendingReadback(null);
    setDraftOpportunity(null);
  };

  const handleToggleRoadmapTask = (taskId: string) => {
    const next = { ...roadmapTasks, [taskId]: !roadmapTasks[taskId] };
    setRoadmapTasks(next);
    saveRoadmapTasks(next, consent, profile);
  };

  const handleSelectRoadmapGoal = (goal: RoadmapGoalTrack) => {
    setRoadmapGoal(goal);
    saveRoadmapGoal(goal, consent, profile);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 pb-24 text-slate-900 lg:pb-8">
      <Header
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        language={language}
        savedCount={Object.keys(applications).length}
        unconfirmedCount={unconfirmedCount}
        demoMode={demoMode}
      />

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
        {activeScreen === 'home' && (
          <HomeScreen
            messages={messages}
            language={language}
            onChangeLanguage={(nextLang) => {
              languageRef.current = nextLang;
              setLanguage(nextLang);
              if (isListeningRef.current) {
                speechProvider.stopListening();
              }
            }}
            isListening={isListening}
            isSpeaking={isSpeaking}
            autoVoice={autoVoice}
            autoVoiceBlocked={autoVoiceBlocked}
            onToggleAutoVoice={handleToggleAutoVoice}
            speechSupported={speechProvider.isSupported()}
            recognitionFailures={recognitionFailures}
            voiceError={voiceError}
            liveTranscript={liveTranscript}
            onChangeLiveTranscript={setLiveTranscript}
            onToggleListening={handleToggleListening}
            onSubmitTranscript={(text, conf) =>
              handleProcessUtterance(text, conf)
            }
            onReplayLast={() => ttsProvider.replay(language, setIsSpeaking)}
            onStopSpeaking={() => ttsProvider.stop()}
            playbackSpeed={playbackSpeed}
            onChangePlaybackSpeed={(speed) => {
              setPlaybackSpeed(speed);
              ttsProvider.setRate(speed);
              if (isSpeaking) {
                ttsProvider.replay(language, setIsSpeaking);
              }
            }}
            pendingReadback={pendingReadback}
            pendingQuestion={pendingQuestion}
            sensitiveWarning={sensitiveWarning}
            onConfirmReadback={handleConfirmReadback}
            demoMode={demoMode}
            onToggleDemoMode={() => setDemoMode((v) => !v)}
            onRunDemoStep={handleRunDemoStep}
            onRunAllDemoSteps={handleRunAllDemoSteps}
            onDemoExternalRedirect={handleDemoExternalRedirect}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'profile' && (
          <ProfileScreen
            profile={profile}
            consent={consent}
            onUpdateProfile={handleUpdateProfile}
            onSaveProfile={handleSaveProfile}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'discover' && (
          <DiscoverScreen
            profile={profile}
            matchResults={filteredMatches}
            allResultsForRoadmap={allMatches}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            savedApplications={applications}
            onSelectForApply={(opp) => {
              setDraftOpportunity(opp);
              setActiveScreen('apply');
            }}
            onToggleSave={handleToggleSaveOpportunity}
            onPracticeInterview={(opp) => {
              setInterviewOpportunity(opp);
              setActiveScreen('interview');
            }}
            roadmapGoal={roadmapGoal}
            onSelectRoadmapGoal={handleSelectRoadmapGoal}
            roadmapTasks={roadmapTasks}
            onToggleRoadmapTask={handleToggleRoadmapTask}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'apply' && (
          <ApplyScreen
            opportunity={draftOpportunity}
            profile={profile}
            language={language}
            onSubmissionConfirmed={handleSubmissionConfirmed}
            onCancelDraft={() => {
              setDraftOpportunity(null);
              setActiveScreen('discover');
            }}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'applications' && (
          <MyApplicationsScreen
            opportunities={DEMO_OPPORTUNITIES}
            records={applications}
            consent={consent}
            onUpdateStatus={handleUpdateApplicationStatus}
            onToggleDocument={handleToggleDocument}
            onRemoveApplication={handleRemoveApplication}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'interview' && (
          <InterviewPrivacyScreen
            profile={profile}
            language={language}
            selectedOpportunity={interviewOpportunity}
            consent={consent}
            onUpdateConsent={handleUpdateConsent}
            onExportData={() =>
              exportAllUserData(consent, profile, applications, roadmapTasks)
            }
            onDeleteAllData={handleDeleteAllData}
            applications={applications}
          />
        )}
      </main>
    </div>
  );
}
