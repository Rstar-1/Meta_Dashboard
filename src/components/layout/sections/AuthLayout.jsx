import React from "react";

import Container from "../../common/Container";

const AuthLayout = React.memo(
  ({
    brandName = "BARASINGHA",
    heroTitle = "Join Scrum!",
    heroSubtitle = "Skip repetitive and manual workflow tasks. Get highly productive through automation and save tons of time!",
    title,
    subtitle,
    children,
    footer,
  }) => (
    <Container version="v0">
      <div
        className="flex bg-white"
        style={{ minHeight: "100vh" }}
      >
        <section
          className="bg-primary w-55 relative overflow-hidden flex flex-column justify-between px-40 py-44"
        >
          <svg
            viewBox="0 0 600 700"
            fill="none"
            aria-hidden="true"
            style={{
              position: "absolute",
              right: "-120px",
              bottom: "-80px",
              width: "540px",
              height: "640px",
              pointerEvents: "none",
            }}
          >
            {[140, 220, 300, 380, 460].map((r) => (
              <circle
                key={r}
                cx="500"
                cy="600"
                r={r}
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="1.5"
              />
            ))}
          </svg>

          <div className="relative z-10">
            <svg width="44" height="44" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <line x1="20" y1="4" x2="20" y2="36" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
              <line x1="6" y1="12" x2="34" y2="28" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
              <line x1="34" y1="12" x2="6" y2="28" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>

          <div className="relative z-10 w-90">
            <h1 className="font-400 largemid-text text-white">
              Hello<br />{heroTitle}
            </h1>
            <p className="text-white text-muted font-300 headpara-text mt-20">
              {heroSubtitle}
            </p>
            <p className="text-white text-muted font-300 para-text mt-80">
              © {new Date().getFullYear()} {brandName}. All rights reserved.
            </p>
          </div>

        </section>

        <div
          className="bg-white w-45 flex justify-center items-center"
        >
          <div className="w-70">
            <p className="font-600 para-text text-dark">{brandName}</p>

            <div className="mt-50">
              <h2 className="font-600 head-text text-dark">{title}</h2>
              {subtitle && <p className="small-text text-gray mt-8">{subtitle}</p>}
            </div>

            <div className="mt-24">{children}</div>

            {footer && <div className="mt-20">{footer}</div>}
          </div>
        </div>
      </div>
    </Container>
  ),
);

AuthLayout.displayName = "AuthLayout";

export default AuthLayout;
