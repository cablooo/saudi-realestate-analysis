import { Header, Logo } from './components/Header';
import { Budget } from './sections/Budget';
import { Cities } from './sections/Cities';
import { Drivers } from './sections/Drivers';
import { Estimator } from './sections/Estimator';
import { Method } from './sections/Method';
import { Overview } from './sections/Overview';
import { Trends } from './sections/Trends';

export default function App() {
  return (
    <>
      <a href="#overview" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <Header />
      <main className="mx-auto max-w-[1120px] px-5">
        <Overview />
        <div className="divide-y divide-[var(--border)]">
          <Cities />
          <Trends />
          <Budget />
          <Drivers />
          <Estimator />
          <Method />
        </div>
      </main>
      <footer className="mt-10 border-t border-line">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-3 px-5 py-8 text-sm text-ink-2">
          <Logo />
          <span>Murabba: a portfolio data analysis by cablooo. Python (pandas, scikit-learn) and React.</span>
          <span className="ml-auto">Synthetic data. Not investment or valuation advice.</span>
        </div>
      </footer>
    </>
  );
}
