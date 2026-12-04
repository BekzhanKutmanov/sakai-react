'use client';

import React, { useContext, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getCoursesListPath } from '@/utils/coursesListPage';
import { AxiosError } from 'axios';
import { LayoutContext } from '@/layout/context/layoutcontext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchLessonShow } from '@/services/courses';
import useErrorMessage from '@/hooks/useErrorMessage';
import useMediaQuery from '@/hooks/useMediaQuery';
import { useLocalization } from '@/layout/context/localizationcontext';
import { mainStepsType } from '@/types/mainStepType';
import { addLesson, deleteStep, fetchElement, fetchSteps, fetchTypes, stepSequenceUpdate } from '@/services/steps';
import GroupSkeleton from '@/app/components/skeleton/GroupSkeleton';
import { NotFound } from '@/app/components/NotFound';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import LessonDocument from '@/app/components/lessons/LessonDocument';
import LessonVideo from '@/app/components/lessons/LessonVideo';
import LessonTest from '@/app/components/lessons/LessonTest';
import LessonPractica from '@/app/components/lessons/LessonPractica';
import LessonLink from '@/app/components/lessons/LessonLink';
import LessonForum from '@/app/components/lessons/LessonForum';
import { Button } from 'primereact/button';
import { getConfirmOptions } from '@/utils/getConfirmOptions';
import { confirmDialog } from 'primereact/confirmdialog';
import { CourseDetailMenu } from '@/app/components/menu/CourseDetailMenu';
import { stepTypeClass } from '@/utils/lessonStepType';

interface LessonResponse {
    lesson: {
        title: string;
        videos_count: string;
        usefullinks_count: string;
        documents_count: string;
        from: string;
        to: string;
    };
}

export default function LessonView({ defaultValue, defaultLessonId }: { defaultValue: boolean; defaultLessonId: string }) {
    const { setMessage } = useContext(LayoutContext);
    const showError = useErrorMessage();
    const { lesson_id } = useParams<{ course_id: string; lesson_id: string }>();
    const { translations } = useLocalization();
    const router = useRouter();

    const [lessonVarId, setLessonVarId] = useState<string>(defaultValue ? defaultLessonId : lesson_id);
    // Ширина, на которой сайдбар AppMenu скрывается
    const sidebarHidden = useMediaQuery('(max-width: 991px)');

    const scrollRef = useRef<HTMLDivElement>(null);
    const prevStepsRef = useRef<mainStepsType[]>([]);

    const [lessonInfoState, setLessonInfoState] = useState<{ title: string; documents_count: string; usefullinks_count: string; videos_count: string; from: string; to: string } | null>(null);
    const [steps, setSteps] = useState<mainStepsType[]>([]);
    const [formVisible, setFormVisible] = useState(false);
    const [types, setTypes] = useState<{ id: number; title: string; name: string; logo: string }[]>([]);
    const [skeleton, setSkeleton] = useState(false);
    const [stepSkeleton, setStepSkeleton] = useState(false);
    const [wasCreated, setWasCreated] = useState(false);
    const [lastStep, setLastStep] = useState<number | null>(null);
    const [draggedId, setDraggedId] = useState<number | string>('');
    const [toggleDragSteps, setToggleDragSteps] = useState<boolean>(false);
    const [toggleDocGenerate, setToggleDocGenerate] = useState<boolean>(false);
    const [documentSteps, setDocumentSteps] = useState<mainStepsType[]>([]);
    const [element, setElement] = useState<{ content: any | null; step: mainStepsType } | null>(null);
    const [selectedId, setSelectId] = useState<number | null>(null);
    const [hasSteps, setHasSteps] = useState(false);
    const [themeNull, setThemeNull] = useState(false);
    const [sequence_number, setSequence_number] = useState<number | null>(null);
    // показывать затухание справа, только если шаги реально не помещаются
    const [trackFade, setTrackFade] = useState(false);

    const queryClient = useQueryClient();
    const { data, isLoading, isError, error } = useQuery<LessonResponse, AxiosError>({
        queryKey: ['lessonKey'],
        queryFn: () => fetchLessonShow(Number(lessonVarId) || null),
        enabled: !!lessonVarId // чтобы не стреляло с null
    });

    const handleFetchElement = async (stepId: number) => {
        if (lessonVarId) {
            setStepSkeleton(true);
            const data = await fetchElement(Number(lessonVarId), stepId);

            if (data.success) {
                setElement({ content: data.content, step: data.step });
            } else {
                setMessage({
                    state: true,
                    value: { severity: 'error', summary: translations.errorTitle, detail: translations.tryAgainLater }
                });
                if (data?.response?.status) {
                    showError(data.response.status);
                }
            }
            setStepSkeleton(false);
        }
    };

    const handleFetchSteps = async (lessonVarId: number | null) => {
        setSkeleton(true);
        const data = await fetchSteps(Number(lessonVarId));

        if (data.success) {
            if (data.steps.length < 1) {
                setHasSteps(true);
            } else {
                setHasSteps(false);
                setSteps(data.steps);
            }
        } else {
            setHasSteps(false);
            setMessage({
                state: true,
                value: { severity: 'error', summary: translations.errorTitle, detail: translations.tryAgainLater }
            });
            if (data?.response?.status) {
                showError(data.response.status);
            }
        }
        setSkeleton(false);
    };

    const handleFetchTypes = async () => {
        setFormVisible(true);
        setSkeleton(true);
        const data = await fetchTypes();
        if (data && Array.isArray(data)) {
            setTypes(data);
            setSkeleton(false);
        } else {
            setSkeleton(false);
            setMessage({
                state: true,
                value: { severity: 'error', summary: translations.errorTitle, detail: translations.tryAgainLater }
            });
            if (data?.response?.status) {
                showError(data.response.status);
            }
        }
    };

    const handleUpdateSequence = async (steps: { id: number; step: number }[]) => {
        setSkeleton(true);
        const secuence = await stepSequenceUpdate(lessonVarId ? Number(lessonVarId) : null, steps);

        if (secuence?.success) {
            if (lessonVarId) handleFetchSteps(Number(lessonVarId));
            setMessage({
                state: true,
                value: { severity: 'success', summary: translations.updateSuccess, detail: '' }
            });
        } else {
            if (secuence?.response?.status) {
                if (secuence?.response?.status == '400') {
                    setMessage({
                        state: true,
                        value: { severity: 'error', summary: translations.errorTitle, detail: secuence?.response?.data?.message }
                    });
                } else {
                    showError(secuence.response.status);
                }
            }
        }
        setSkeleton(false);
    };

    const handleAddLesson = async (lessonId: number, typeId: number) => {
        setFormVisible(false);
        const forSequence_number = lastStep && lastStep > 0 ? (!sequence_number || sequence_number < 1 ? lastStep + 1 : sequence_number) : sequence_number;

        const data = await addLesson({ lesson_id: lessonId, type_id: typeId }, forSequence_number || 0);
        if (data.success) {
            setSequence_number(null);
            setWasCreated(true);
            handleFetchSteps(Number(lessonId));
            setMessage({
                state: true,
                value: { severity: 'success', summary: translations.successAdd, detail: '' }
            });
        } else {
            if (data?.message) {
                const teachers = () => {
                    if (data?.response?.data.teachers?.length) {
                        return (
                            <div className="flex flex-col gap-2">
                                {data.response?.data.teachers?.map((item: any, idx: number) => {
                                    return (
                                        <div key={idx} className={`flex gap-1 flex-col`}>
                                            <span>
                                                {item?.last_name} {item?.name && item?.name[0] + '.'} {item?.father_name && item?.father_name.length > 1 && item?.father_name[0] + '.'}
                                            </span>
                                            <small className="text-[var(--mainColor)] underline">{item?.streams?.map((item: number) => item + ' ')}</small>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    } else {
                        return '';
                    }
                };

                setMessage({
                    state: true,
                    value: { severity: 'error', summary: data?.response?.data?.message, detail: <div style={{ whiteSpace: 'pre-line' }}>{teachers()}</div> }
                });
            } else if (data?.response?.status) {
                if (data?.response?.status == '400') {
                    setMessage({
                        state: true,
                        value: { severity: 'error', summary: translations.errorTitle, detail: data?.response?.data?.message }
                    });
                } else {
                    showError(data.response.status);
                }
            } else {
                setMessage({
                    state: true,
                    value: { severity: 'error', summary: translations.addError, detail: '' }
                });
            }
        }
    };

    const handleDeleteStep = async () => {
        const data = await deleteStep(Number(lessonVarId), Number(selectedId));
        if (data.success) {
            // contextFetchThemes(Number(course_id), null);
            await queryClient.invalidateQueries({ queryKey: ['themes'] });
            handleFetchSteps(Number(lessonVarId));
            setMessage({
                state: true,
                value: { severity: 'success', summary: translations.deleteSuccess, detail: '' }
            });
            setSelectId(null);
        } else {
            setMessage({
                state: true,
                value: { severity: 'error', summary: translations.deleteError, detail: '' }
            });
            if (data?.response?.status) {
                if (data?.response?.status == '400') {
                    setMessage({
                        state: true,
                        value: { severity: 'error', summary: translations.errorTitle, detail: data?.response?.data?.message }
                    });
                } else {
                    showError(data.response.status);
                }
            }
        }
    };

    const handleDrop = (e: any, index: number) => {
        // В режиме ИИ-генерации перетаскиваются документы, а не шаги — порядок шагов не меняем
        if (toggleDragSteps) return;

        const rawIndex = e.dataTransfer.getData('index');
        if (rawIndex === '') return; // перетащили что-то постороннее
        // getData возвращает строку — приводим к числу, иначе сравнение всегда true
        const startI = Number(rawIndex);

        if (!Number.isNaN(startI) && startI !== index) {
            const newStepsPosition = [];
            if (steps && steps?.length > 0) {
                const arr = [...steps];
                [arr[startI], arr[index]] = [arr[index], arr[startI]];
                if (arr) {
                    for (let i = 0; i < arr?.length; i++) {
                        const step = { id: arr[i]?.id, step: i + 1 };
                        newStepsPosition?.push(step);
                    }
                }
            }
            if (newStepsPosition.length) {
                handleUpdateSequence(newStepsPosition);
            }
        }
    };

    // lesson info render
    const lessonInfo = (
        <div className="lv-hero">
            {/* На мобильных сайдбар скрыт — даём прямой переход к списку курсов.
                Сетка [кнопка | заголовок | пустая колонка той же ширины] держит заголовок по центру. */}
            <div className={`lv-hero__row ${sidebarHidden ? 'lv-hero__row--with-back' : ''}`}>
                {sidebarHidden && (
                    <button type="button" onClick={() => router.push(getCoursesListPath())} aria-label={translations.back} title={translations.back} className="lv-hero__back">
                        <i className="pi pi-arrow-left" style={{ fontSize: '15px' }} />
                    </button>
                )}
                <h2 className="lv-hero__title">{lessonInfoState?.title ? lessonInfoState?.title : '---'}</h2>
                {sidebarHidden && <span aria-hidden="true" />}
            </div>
            {lessonInfoState?.from && lessonInfoState?.to && (
                <div className="lv-hero__meta" title={translations.lessonAvailability}>
                    <span className="lv-chip-glass">
                        <i className="pi pi-calendar" />
                        <span>{translations.availableFrom}</span>
                        <b>{lessonInfoState?.from}</b>
                        <span>—</span>
                        <b>{lessonInfoState?.to}</b>
                    </span>
                </div>
            )}
        </div>
    );

    // step render
    const step = (item: mainStepsType, icon: string, step: number, idx: number) => {
        // В режиме ИИ подсвечиваем выбранный документ, в обычном — открытый шаг
        const isActive = toggleDragSteps ? draggedId === item?.id : step === selectedId;
        const hasScore = item?.type?.name === 'practical' || item?.type?.name === 'test';

        return (
            <div
                draggable
                onDragStart={(e) => {
                    e.dataTransfer.setData('index', String(idx));
                }}
                onDrop={(e) => handleDrop(e, idx)}
                onDragOver={(e) => e.preventDefault()}
                className={`lv-step ${stepTypeClass(item?.type?.name)} ${isActive ? 'is-active' : ''}`}
                title={item?.type?.title}
                onClick={() => {
                    if (toggleDragSteps) {
                        setDraggedId(item?.id);
                    } else {
                        setSelectId(step);
                        handleFetchElement(step);
                    }
                }}
            >
                <span className="lv-step__label">
                    <span>{idx + 1}</span>
                    {hasScore && (
                        <span title={`${item.score} ${translations.scoreUnit}`} className="lv-step__score">
                            {item.score}
                        </span>
                    )}
                </span>

                <div className="lv-step__tile">
                    <i className={icon}></i>
                </div>
            </div>
        );
    };

    const handleDragStart = (id: number | string) => {
        setDraggedId(id);
    };

    const handlePreparation = (steps: mainStepsType[]) => {
        const forSteps = steps?.filter((item) => item?.type?.name === 'document' && item?.id_parent);
        if (forSteps && forSteps?.length > 0) {
            setToggleDragSteps(true);
            setDocumentSteps(forSteps);
            return true;
        } else {
            setToggleDragSteps(true);
            setDocumentSteps([]);
            return true;
        }
    };

    useEffect(() => {
        if (defaultValue) {
            setLessonVarId(defaultLessonId);
        } else {
            setLessonVarId(lesson_id);
        }
    }, [lesson_id, defaultLessonId]);

    useEffect(() => {
        if (data?.lesson) {
            setLessonInfoState({
                title: data?.lesson?.title,
                videos_count: data?.lesson?.videos_count,
                usefullinks_count: data?.lesson?.usefullinks_count,
                documents_count: data?.lesson?.documents_count,
                from: data?.lesson?.from,
                to: data?.lesson?.to
            });
        }
    }, [data]);

    useEffect(() => {
        if (isError) {
            setMessage({
                state: true,
                value: { severity: 'error', summary: translations.errorTitle, detail: translations.tryAgainLater }
            });

            if (error?.response?.status) {
                showError(error.response.status);
            }
        }
    }, [isError]);

    useEffect(() => {
        if (Array.isArray(steps) && steps.length > 0) {
            let max = 0;
            steps?.forEach((item) => {
                if (item.step > max) {
                    max = item.step;
                }
            });

            if (max) {
                setLastStep(max);
            }

            let stepId: number | null = null;

            if (wasCreated) {
                // находим шаг, которого не было в предыдущем массиве
                const prevIds = prevStepsRef.current.map((s) => s.id);
                const newStep = steps.find((s) => !prevIds.includes(s.id));

                if (newStep) {
                    stepId = newStep.id;
                } else {
                    stepId = steps[steps.length - 1].id; // fallback: берем последний
                }
            } else {
                if (selectedId) {
                    stepId = selectedId;
                } else {
                    stepId = steps[0].id; // если просто загрузка — берем первый
                }
            }

            if (stepId !== null) {
                setSelectId(stepId);
                handleFetchElement(stepId);
            }

            // сохраняем текущие steps для следующего сравнения
            prevStepsRef.current = steps;
            setWasCreated(false);
        }
    }, [steps]);

    useEffect(() => {
        if (lessonVarId) {
            handleFetchSteps(Number(lessonVarId));
        }
    }, [lessonVarId]);

    // UI: затухание правого края ленты шагов при переполнении
    useEffect(() => {
        const el = scrollRef.current;
        if (!el) {
            setTrackFade(false);
            return;
        }
        const update = () => setTrackFade(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
        update();
        el.addEventListener('scroll', update, { passive: true });
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
        ro?.observe(el);
        return () => {
            el.removeEventListener('scroll', update);
            ro?.disconnect();
        };
    }, [steps, documentSteps, toggleDragSteps, toggleDocGenerate, skeleton, hasSteps]);

    // UI: подкручиваем ленту, чтобы активный шаг был виден (например, только что созданный)
    useEffect(() => {
        const el = scrollRef.current;
        const active = el?.querySelector<HTMLElement>('.lv-step.is-active');
        if (!el || !active) return;
        const a = active.getBoundingClientRect();
        const c = el.getBoundingClientRect();
        if (a.left < c.left) el.scrollBy({ left: a.left - c.left - 8, behavior: 'smooth' });
        else if (a.right > c.right) el.scrollBy({ left: a.right - c.right + 8, behavior: 'smooth' });
    }, [selectedId, steps, skeleton]);

    if (themeNull) {
        return (
            <div>
                <NotFound titleMessage={translations.noThemes} />
            </div>
        );
    }

    return (
        <>
            <Dialog
                header={translations.selectStepType}
                visible={formVisible}
                className="w-[92%] sm:w-[480px]"
                onHide={() => {
                    if (!formVisible) return;
                    setFormVisible(false);
                    // не переносим введённую позицию в следующее открытие диалога
                    setSequence_number(null);
                }}
            >
                <div className="flex flex-col gap-3">
                    <div className="flex flex-col">
                        <label className="lv-field-label" htmlFor="lv-step-position">
                            {translations.position}
                        </label>
                        <InputText
                            id="lv-step-position"
                            type="number"
                            placeholder={lastStep ? String(lastStep + 1) : ''}
                            className="w-full"
                            value={sequence_number ? String(sequence_number) : ''}
                            onChange={(e) => {
                                setSequence_number(Number(e.target.value));
                            }}
                        />
                    </div>
                    {skeleton ? (
                        <GroupSkeleton count={1} size={{ width: '100%', height: '5rem' }} />
                    ) : (
                        <div className="lv-type-grid">
                            {types.map((item) => (
                                <button
                                    type="button"
                                    key={item?.id}
                                    className={`lv-type-card ${stepTypeClass(item?.name)}`}
                                    onClick={() => {
                                        handleAddLesson(Number(lessonVarId), item?.id);
                                    }}
                                >
                                    <span className="lv-type-card__icon">
                                        <i className={`${item?.logo}`}></i>
                                    </span>
                                    <span>{item.title}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </Dialog>

            <div className={'main-bg lv-root mb-4'}>
                {/* lesson info section */}
                {isLoading ? <GroupSkeleton count={1} size={{ width: '100%', height: '5rem' }} /> : lessonInfo}

                {/* steps section */}
                {skeleton ? (
                    <div className="lv-steps">
                        <div className="flex items-center gap-2 py-2">
                            <GroupSkeleton count={1} size={{ width: '52px', height: '52px' }} />
                            <GroupSkeleton count={1} size={{ width: '52px', height: '52px' }} />
                            <GroupSkeleton count={1} size={{ width: '52px', height: '52px' }} />
                        </div>
                    </div>
                ) : (
                    <div className="lv-steps">
                        {!hasSteps && (
                            <div className="lv-steps__scroller">
                                {toggleDocGenerate ? (
                                    <div className="lv-mode">
                                        <div className="lv-mode__head">
                                            <button type="button" className="lv-mode__close" aria-label={translations.back} onClick={() => setToggleDocGenerate(false)}>
                                                <i className="pi pi-times"></i>
                                            </button>
                                            <span className="lv-mode__title">
                                                <i className="pi pi-file-word"></i>
                                                {translations.wordTestGeneration}
                                            </span>
                                        </div>
                                    </div>
                                ) : toggleDragSteps ? (
                                    <div className="lv-mode">
                                        <div className="lv-mode__head">
                                            <button type="button" className="lv-mode__close" aria-label={translations.back} onClick={() => setToggleDragSteps(false)}>
                                                <i className="pi pi-times"></i>
                                            </button>
                                            <span className="lv-mode__title">
                                                {translations.aiTestGeneration}
                                                <i className="pi pi-microchip-ai"></i>
                                            </span>
                                        </div>
                                        <span className="lv-mode__hint">
                                            {translations.testVariantsHint} <span className="opacity-60 text-[13px]">{translations.optional}</span>
                                        </span>
                                        {documentSteps?.length > 0 && (
                                            <div ref={scrollRef} className={`lv-steps__track ${trackFade ? 'lv-steps__track--fade' : ''}`}>
                                                {documentSteps?.map((item, idx) => (
                                                    <div key={item.id} draggable onDragStart={() => handleDragStart(item.id)}>
                                                        {step(item, item.type.logo, item.id, idx)}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div ref={scrollRef} className={`lv-steps__track ${trackFade ? 'lv-steps__track--fade' : ''}`}>
                                        {steps.map((item, idx) => (
                                            <React.Fragment key={item.id}>{step(item, item.type.logo, item.id, idx)}</React.Fragment>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {(hasSteps || (!toggleDragSteps && !toggleDocGenerate)) && (
                            <div className="lv-steps__actions">
                                <button
                                    type="button"
                                    onClick={handleFetchTypes}
                                    aria-label={translations.selectStepType}
                                    title={translations.selectStepType}
                                    className={`lv-add-tile ${hasSteps ? 'lv-add-tile--pulse' : ''}`}
                                >
                                    <i className="pi pi-plus"></i>
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {hasSteps && (
                    <div className="lv-empty">
                        <i className="pi pi-inbox"></i>
                        <b>{translations.noSteps}</b>
                    </div>
                )}

                {element?.step.type.title && (
                    <div className={`lv-element-head ${stepTypeClass(element?.step?.type?.name)}`}>
                        <div className="lv-element-head__body">
                            <span className="lv-element-head__title">{element?.step.type.title}</span>
                            <span className="lv-pill">
                                <b>{element?.step?.step === 0 ? '1' : element?.step?.step}</b> {translations.positionUnit}
                            </span>
                        </div>
                    </div>
                )}

                {stepSkeleton ? (
                    <GroupSkeleton count={1} size={{ width: '100%', height: '12rem' }} />
                ) : (
                    <div>
                        {element?.step.type.name === 'document' && (
                            <LessonDocument
                                element={element?.step}
                                content={element?.content}
                                fetchPropElement={(stepId) => {
                                    handleFetchElement(stepId);
                                    handleFetchSteps(Number(lessonVarId));
                                }}
                                clearProp={hasSteps}
                            />
                        )}
                        {element?.step.type.name === 'video' && (
                            <LessonVideo
                                element={element?.step}
                                content={element?.content}
                                fetchPropElement={(stepId) => {
                                    handleFetchElement(stepId);
                                    handleFetchSteps(Number(lessonVarId));
                                }}
                                clearProp={hasSteps}
                            />
                        )}

                        {element?.step.type.name === 'test' && (
                            <LessonTest
                                preparation={() => handlePreparation(steps)}
                                docPreparationTrue={() => {
                                    setToggleDocGenerate(true);
                                }}
                                docPreparationFalse={() => {
                                    setToggleDocGenerate(false);
                                }}
                                aiTestStat={toggleDragSteps}
                                docGenerageState={toggleDocGenerate}
                                aiTestSet={() => setToggleDragSteps(false)}
                                forAiTestId={draggedId}
                                aiTestSteps={documentSteps}
                                element={element?.step}
                                content={element?.content}
                                fetchPropElement={(stepId) => {
                                    handleFetchElement(stepId);
                                    handleFetchSteps(Number(lessonVarId));
                                }}
                                fetchPropThemes={async () => await queryClient.invalidateQueries({ queryKey: ['themes'] })}
                                clearProp={hasSteps}
                            />
                        )}
                        {element?.step.type.name === 'practical' && (
                            <LessonPractica
                                element={element?.step}
                                content={element?.content}
                                fetchPropElement={(stepId) => {
                                    handleFetchElement(stepId);
                                    handleFetchSteps(Number(lessonVarId));
                                }}
                                fetchPropThemes={async () => await queryClient.invalidateQueries({ queryKey: ['themes'] })}
                                clearProp={hasSteps}
                            />
                        )}
                        {element?.step.type.name === 'link' && (
                            <LessonLink
                                element={element?.step}
                                content={element?.content}
                                fetchPropElement={(stepId) => {
                                    handleFetchElement(stepId);
                                    handleFetchSteps(Number(lessonVarId));
                                }}
                                clearProp={hasSteps}
                            />
                        )}
                        {element?.step.type.name === 'forum' && (
                            <LessonForum
                                element={element?.step}
                                content={element?.content}
                                fetchPropElement={(stepId) => {
                                    handleFetchElement(stepId);
                                    handleFetchSteps(Number(lessonVarId));
                                }}
                                clearProp={hasSteps}
                            />
                        )}
                    </div>
                )}

                <div className="lv-footer">
                    <Button
                        icon={'pi pi-trash'}
                        label={translations.deleteStep}
                        className="lv-btn lv-btn--danger"
                        size="small"
                        disabled={hasSteps || toggleDragSteps}
                        onClick={() => {
                            const options = getConfirmOptions(Number(), () => handleDeleteStep());
                            confirmDialog(options);
                        }}
                    />
                </div>
            </div>
            <CourseDetailMenu />
        </>
    );
}
