import { useEffect, useState } from "react";
import { analyzePortfolio, analyzeTax, getHealth, getPortfolioData } from "./api/client";
import Navbar from "./components/layout/Navbar";
import LandingPage from "./components/layout/LandingPage";
import TabBar from "./components/layout/TabBar";
import ClarificationModal from "./components/shared/ClarificationModal";
import LoadingOrb from "./components/shared/LoadingOrb";
import UploadZone from "./components/portfolio/UploadZone";
import PortfolioDashboard from "./components/portfolio/PortfolioDashboard";
import TaxForm from "./components/tax/TaxForm";
import RegimeComparison from "./components/tax/RegimeComparison";
import DeductionGaps from "./components/tax/DeductionGaps";
import TaxAIAnalysis from "./components/tax/AIAnalysis";
import AgentLog from "./components/shared/AgentLog";
import ErrorBoundary from "./components/shared/ErrorBoundary";
import useAgent from "./hooks/useAgent";

const App = () => {
  const [showLanding, setShowLanding] = useState(true);
  const [tab, setTab] = useState("portfolio");
  const [modelName, setModelName] = useState("model");

  const [portfolioData, setPortfolioData] = useState(null);

  const portfolioAgent = useAgent(async (sessionId, clarification) =>
    analyzePortfolio(sessionId, clarification)
  );

  const taxAgent = useAgent(async (formData, clarification) =>
    analyzeTax(formData, clarification)
  );

  useEffect(() => {
    let cancelled = false;
    const loadHealth = async () => {
      try {
        const data = await getHealth();
        if (!cancelled) setModelName(data?.model || "model");
      } catch (_err) {
        if (!cancelled) setModelName("model");
      }
    };
    loadHealth();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const loadPortfolioData = async () => {
      if (portfolioAgent.status !== "done" || !portfolioAgent.sessionId) return;
      try {
        const data = await getPortfolioData(portfolioAgent.sessionId);
        setPortfolioData(data);
      } catch (_err) {
        setPortfolioData(null);
      }
    };

    loadPortfolioData();
  }, [portfolioAgent.status, portfolioAgent.sessionId]);

  const renderPortfolio = () => {
    if (portfolioAgent.status === "uploading" || portfolioAgent.status === "analyzing") {
      return <LoadingOrb status={portfolioAgent.status} />;
    }

    if (portfolioAgent.status === "done" && portfolioData) {
      return (
        <ErrorBoundary
          onReset={() => {
            setPortfolioData(null);
            portfolioAgent.reset();
          }}
        >
          <PortfolioDashboard
            data={portfolioData}
            analysis={portfolioAgent.result?.analysis || ""}
            toolLog={portfolioAgent.toolLog}
            modelName={modelName}
            onReset={() => {
              setPortfolioData(null);
              portfolioAgent.reset();
            }}
          />
        </ErrorBoundary>
      );
    }

    return (
      <UploadZone
        markUploading={portfolioAgent.markUploading}
        errorMessage={portfolioAgent.error}
        onUploaded={async (sessionId) => {
          portfolioAgent.setSessionId(sessionId);
          await portfolioAgent.run(sessionId);
        }}
      />
    );
  };

  const renderTax = () => {
    if (taxAgent.status === "analyzing" || taxAgent.status === "uploading") {
      return <LoadingOrb status={taxAgent.status} />;
    }

    return (
      <div className="space-y-4">
        <TaxForm
          status={taxAgent.status}
          portfolioSessionId={portfolioAgent.sessionId}
          onAnalyze={async (payload) => {
            taxAgent.setSessionId(payload.session_id);
            await taxAgent.run(payload);
          }}
        />

        {taxAgent.status === "done" && (
          <>
            <RegimeComparison comparison={taxAgent.result?.regime_comparison || {}} />
            <DeductionGaps gaps={taxAgent.result?.missed_deductions || []} />
            <TaxAIAnalysis
              analysis={taxAgent.result?.analysis || ""}
              modelName={modelName}
              comparison={taxAgent.result?.regime_comparison || {}}
            />
            <AgentLog toolLog={taxAgent.toolLog} />
          </>
        )}

        {taxAgent.status === "error" && (
          <div className="rounded-card border border-fs-danger bg-red-500/10 p-4 text-sm text-red-200">
            {taxAgent.error}
          </div>
        )}
      </div>
    );
  };

  const activeAgent = tab === "portfolio" ? portfolioAgent : taxAgent;

  return (
    <div className="min-h-screen bg-[#fafafa] text-black font-medium">
      <Navbar onLogoClick={() => setShowLanding(true)} />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8">
        {showLanding ? (
          <LandingPage
            onEnter={(nextTab) => {
              setTab(nextTab);
              setShowLanding(false);
            }}
          />
        ) : (
          <>
            <TabBar activeTab={tab} setActiveTab={setTab} />
            {tab === "portfolio" ? renderPortfolio() : renderTax()}
          </>
        )}
      </main>

      <ClarificationModal
        open={activeAgent.status === "needs_clarification"}
        clarification={activeAgent.clarificationQ}
        onSubmit={async (answer) => {
          await activeAgent.submitClarification(answer);
        }}
      />
    </div>
  );
};

export default App;
