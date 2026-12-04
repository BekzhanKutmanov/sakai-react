import { getConfirmOptions } from '@/utils/getConfirmOptions';
import { Button } from 'primereact/button';
import { faPlay } from '@fortawesome/free-solid-svg-icons';
import MyFontAwesome from '../MyFontAwesome';
import useShortText from '@/hooks/useShortText';
import { useEffect, useRef, useState } from 'react';
import { ProgressSpinner } from 'primereact/progressspinner';
import { confirmDialog } from 'primereact/confirmdialog';
import useMediaQuery from '@/hooks/useMediaQuery';
import Link from 'next/link';
import { useLocalization } from '@/layout/context/localizationcontext';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import ReactMarkdown from 'react-markdown';
import { stepTypeClass } from '@/utils/lessonStepType';

export default function LessonCard({
    status,
    onSelected,
    onDelete,
    cardValue,
    cardBg,
    typeColor,
    type,
    lessonDate,
    urlForPDF,
    urlForDownload,
    videoVisible,
    videoShorts,
    answers,
    mathDescriptionState
}: {
    status: string;
    onSelected?: (id: number, type: string) => void;
    onDelete?: (id: number) => void;
    cardValue: { title: string; id: number; desctiption?: string; type?: string; photo?: string; url?: string; document?: string; score?: number; aiCreate?: boolean };
    cardBg: string;
    type: { typeValue: string; icon: string };
    typeColor: string;
    lessonDate: string;
    urlForPDF: () => void;
    urlForDownload: string;
    videoVisible?: (id: string | null) => void;
    videoShorts?: boolean; // YouTube Shorts — вертикальное превью
    answers?: { id?: number | null; text: string; is_correct: boolean }[];
    mathDescriptionState?: () => boolean;
}) {
    const { translations } = useLocalization();
    const shortDoc = useShortText(cardValue?.document || '', 100);

    const [progressSpinner, setProgressSpinner] = useState(false);
    const spinnerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const media = useMediaQuery('(max-width: 640px)');

    const isDoc = type.typeValue === 'doc';
    const isPractica = type.typeValue === 'practica';
    const isLink = type.typeValue === 'link';
    const isVideo = type.typeValue === 'video';

    // раньше здесь был setInterval без очистки — он копился при каждом клике
    const toggleSpinner = () => {
        setProgressSpinner(true);
        if (spinnerTimer.current) clearTimeout(spinnerTimer.current);
        spinnerTimer.current = setTimeout(() => {
            setProgressSpinner(false);
        }, 2000);
    };

    useEffect(() => {
        return () => {
            if (spinnerTimer.current) clearTimeout(spinnerTimer.current);
        };
    }, []);

    const toSentPDF = () => {
        toggleSpinner();
        urlForPDF();
    };

    const lessonCardEvents = () => {
        if (isDoc || isPractica) {
            toSentPDF();
        } else if (isLink) {
            window.open(cardValue?.url || '#', '_blank');
        }
    };

    const spinner = progressSpinner && <ProgressSpinner style={{ width: '16px', height: '16px', margin: 0 }} strokeWidth="8" fill="white" className="!stroke-green-500" animationDuration=".5s" />;

    const downloadBtn = (
        <a href={urlForDownload} download target="_blank" rel="noopener noreferrer">
            <Button icon="pi pi-download" size="small" className="lv-btn lv-btn--soft" aria-label="download" />
        </a>
    );

    // video preview: обычное видео — 16:9, Shorts — 9:16
    const videoPreviw = isVideo && (
        <div
            className={`group relative w-full self-center bg-black shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden rounded-2xl cursor-pointer ${videoShorts ? 'max-w-[240px] aspect-[9/16]' : 'max-w-[640px] aspect-video'}`}
            onClick={() => videoVisible?.(type.typeValue)}
        >
            <img
                src={(cardValue.photo && cardValue.photo) || '/layout/images/no-image.png'}
                onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.src.endsWith('/layout/images/no-image.png')) img.src = '/layout/images/no-image.png';
                }}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                alt={translations.videoAlt}
            />

            {/* затемнение */}
            <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-black/20 group-hover:from-black/70 transition-colors duration-300"></div>

            {/* бейдж */}
            <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-[2px] rounded-full bg-black/60 text-white text-[11px] sm:text-[12px] backdrop-blur-sm">
                <i className={`pi pi-youtube ${videoShorts ? 'text-white' : 'text-red-500'} text-[12px]`}></i>
                <span>{videoShorts ? 'Shorts' : 'YouTube'}</span>
            </div>

            {/* Иконка-кнопка */}
            <div className="absolute inset-0 flex justify-center items-center">
                <div className="relative z-10 w-[50px] h-[50px] sm:w-[64px] sm:h-[64px] pl-[3px] rounded-full bg-white/95 text-[var(--mainColor)] flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <MyFontAwesome icon={faPlay} />
                </div>
            </div>
        </div>
    );

    const description = isPractica ? (
        cardValue?.desctiption && mathDescriptionState ? (
            !mathDescriptionState() ? (
                <div className="w-full break-words" dangerouslySetInnerHTML={{ __html: cardValue.desctiption }} />
            ) : (
                <div className={'max-w-[300px] sm:max-w-full overflow-hidden text-nowrap text-ellipsis'}>
                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {cardValue.desctiption}
                    </ReactMarkdown>
                </div>
            )
        ) : null
    ) : cardValue?.desctiption && cardValue?.desctiption !== 'null' ? (
        <div className="w-full break-words">{cardValue.desctiption}</div>
    ) : null;

    const showDate = status === 'working' && !!lessonDate;

    // кнопки слева: открыть / скачать / перейти
    const primaryActions =
        status === 'student' && isDoc ? (
            <div className="lv-card__footer-group">
                {spinner}
                {downloadBtn}
            </div>
        ) : isDoc ? (
            <div className="lv-card__footer-group">
                <Button onClick={lessonCardEvents} icon="pi pi-eye" size="small" label={!media ? translations.open : undefined} disabled={progressSpinner} />
                {downloadBtn}
                {spinner}
            </div>
        ) : isPractica && urlForDownload.length > 1 ? (
            <div className="lv-card__footer-group">{downloadBtn}</div>
        ) : isLink ? (
            <div className="lv-card__footer-group">
                <Button onClick={lessonCardEvents} icon="pi pi-external-link" size="small" label={!media ? translations.goTo : undefined} disabled={progressSpinner} />
                {spinner}
            </div>
        ) : null;

    const editActions = status === 'working' && (
        <div className="lv-card__footer-group lv-card__footer-group--end">
            <Button
                icon={'pi pi-pencil'}
                label={!media ? translations.edit : ''}
                size="small"
                className="lv-btn lv-btn--soft"
                onClick={() => {
                    onSelected && onSelected(cardValue.id, cardValue?.type || '');
                }}
            />
            <Button
                icon={'pi pi-trash'}
                size="small"
                className="lv-btn lv-btn--danger"
                label={!media ? translations.delete : ''}
                onClick={() => {
                    const options = getConfirmOptions(Number(cardValue.id), () => onDelete && onDelete(cardValue.id));
                    confirmDialog(options);
                }}
            />
        </div>
    );

    return (
        <div className={`lv-card ${stepTypeClass(type.typeValue)}`}>
            {/* header */}
            <div className="lv-card__head">
                <div className="lv-card__titles">
                    <div className="lv-card__title">{cardValue?.title}</div>
                    {(showDate || !!cardValue.score) && (
                        <div className="lv-card__meta">
                            {!!cardValue.score && (
                                <span className="lv-score">
                                    <i className="pi pi-star-fill text-[11px]"></i>
                                    {translations.score}: <b>{cardValue.score}</b>
                                </span>
                            )}
                            {showDate && (
                                <span className="lv-pill">
                                    <i className="pi pi-calendar"></i>
                                    {lessonDate}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* body */}
            {!isPractica && shortDoc && <div className="lv-card__text">{shortDoc}</div>}

            {isPractica && cardValue.url ? (
                <Link href={cardValue?.url} target="_blank" className="lv-card__link self-start">
                    <i className="pi pi-link"></i>
                    <span>{cardValue?.url}</span>
                </Link>
            ) : (
                isLink && (
                    <Link href={cardValue?.url ? cardValue?.url : '#'} target="_blank" className="lv-card__link self-start">
                        <i className="pi pi-external-link"></i>
                        <span>{cardValue?.url}</span>
                    </Link>
                )
            )}

            {answers && (
                <div className="lv-answers">
                    {answers.map((item, idx) => (
                        <div key={item.id ?? idx} className={`lv-answer ${item.is_correct ? 'is-correct' : ''}`}>
                            <i className={item.is_correct ? 'pi pi-check-circle' : 'pi pi-circle'}></i>
                            <span className="break-words">{item.text}</span>
                        </div>
                    ))}
                </div>
            )}

            {description && <div className="lv-card__text text-sm">{description}</div>}

            {/* video preview */}
            {videoPreviw}

            {/* actions */}
            {(primaryActions || editActions) && (
                <div className="lv-card__footer">
                    {primaryActions}
                    {editActions}
                </div>
            )}
        </div>
    );
}
