import { Bell } from "lucide-react";

const Navbar = ({ onLogoClick }) => {
  return (
    <nav className="flex items-center justify-between border-b-2 border-black bg-white px-6 py-4">
      <div className="flex items-center gap-6">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
          aria-label="Go to landing page"
        >
          {/* Logo icon approximation */}
          <div className="grid grid-cols-2 gap-0.5">
            <div className="h-3 w-3 rounded-tl-xl bg-black" />
            <div className="h-3 w-3 rounded-tr-xl bg-gray-600" />
            <div className="h-3 w-3 rounded-bl-xl bg-gray-400" />
            <div className="h-3 w-3 rounded-br-xl bg-emerald-500" />
          </div>
          <span className="text-xl font-black tracking-tight text-black">FinSight</span>
        </button>
        <p className="text-sm font-medium text-gray-500">Your money, finally making sense.</p>
      </div>
    </nav>
  );
};

export default Navbar;
