import {
  WORDS_PER_BOOK,
  WORDS_PER_TOKEN,
  type WrappedReport,
} from '../../shared/report.ts';
import { BigNumber } from '../components/BigNumber.tsx';
import { BookShelf, booksPerSpine } from '../components/BookShelf.tsx';
import { Coverage } from '../components/Coverage.tsx';
import { useI18n } from '../i18n/index.tsx';

function Shelf({ report }: { report: WrappedReport }) {
  const { t, formatNumber } = useI18n();
  const { books, outputTokens } = report;
  const words = formatNumber(WORDS_PER_BOOK);
  const perSpine = booksPerSpine(books);
  return (
    <>
      <BookShelf books={books} />
      <p className="poster-note">
        {t('slide.tokens.note', { tokens: formatNumber(outputTokens), words })}
        {perSpine > 1 &&
          ` ${t('slide.tokens.spines', { count: formatNumber(perSpine) })}`}
      </p>
    </>
  );
}

/** Before the first book is full: one spine, printed as far as it goes. */
function FirstBook({ tokens }: { tokens: number }) {
  const { t, formatShare } = useI18n();
  const share = (tokens * WORDS_PER_TOKEN) / WORDS_PER_BOOK;
  return (
    <>
      <svg className="shelf first-book print" aria-hidden="true">
        <rect width={`${share * 100}%`} height="100%" />
      </svg>
      <p className="poster-note">
        {t('slide.tokens.first', { share: formatShare(share) })}
      </p>
    </>
  );
}

export function TokensSlide({ report }: { report: WrappedReport }) {
  const { t, plural } = useI18n();
  const { books, outputTokens } = report;
  return (
    <div className="poster">
      <h2 className="poster-title">
        <span className="poster-line">{t('slide.tokens.before')}</span>{' '}
        <BigNumber value={books || outputTokens} />{' '}
        <span className="poster-line">
          {books > 0
            ? plural('slide.tokens.books', books)
            : plural('slide.tokens.tokens', outputTokens)}
        </span>
      </h2>
      {books > 0 ? (
        <Shelf report={report} />
      ) : (
        <FirstBook tokens={outputTokens} />
      )}
      <Coverage range={report.coverage.usage} />
    </div>
  );
}
