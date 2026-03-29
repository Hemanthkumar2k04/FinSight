const Card = ({ title, right, children, className = "", titleClassName = "" }) => {
  return (
    <section className={`rounded-xl border-2 border-black bg-white p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${className}`}>
      {(title || right) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title ? (
            <h3 className={`text-sm font-bold tracking-wide text-black ${titleClassName}`.trim()}>{title}</h3>
          ) : (
            <span />
          )}
          {right}
        </div>
      )}
      {children}
    </section>
  );
};

export default Card;
