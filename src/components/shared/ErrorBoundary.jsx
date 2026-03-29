import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected rendering error",
    };
  }

  componentDidCatch(error, errorInfo) {
    // Keep this in console for local debugging without crashing the full app.
    // eslint-disable-next-line no-console
    console.error("Dashboard render error:", error, errorInfo);
  }

  reset = () => {
    this.setState({ hasError: false, errorMessage: "" });
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <section className="rounded-card border-2 border-black bg-white p-6 text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <h3 className="text-lg font-semibold">Could not render analysis</h3>
          <p className="mt-2 text-sm text-gray-600">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.reset}
            className="mt-4 rounded-input border-2 border-black bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-100"
          >
            Upload Another Statement
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
