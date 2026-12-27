import React from "react";
import Container from "../../common/Container";
import Image from "../../common/Image";
import digitalVideo from "../../../assets/digital.mp4";

const AuthLayout = React.memo(
  ({
    brandName = "BARASINGHA",
    title = "Welcome Back!",
    subtitle,
    children,
    footer,
    videoSrc,
    centered = false,
  }) => (
    <Container version="v0">
      <div className="flex overflow-hidden" style={{ height: "calc(100vh - 0px)" }}>
        <section className="bg-primary w-55 sm-hidden relative overflow-hidden" style={{ height: "100%" }}>
          <Image
            src={videoSrc || digitalVideo}
            alt={brandName}
            className="w-full h-full object-cover"
            style={{ objectPosition: "70% 0%" }}
          />
        </section>

        <div
          className="bg-white w-45 sm-w-full flex justify-center items-center"
          style={{ height: "100%" }}
        >
          <div className="w-75 sm-w-full" style={{ maxWidth: 480 }}>
            <div>
              <p
                className={centered ? "font-500 text-dark para-text uppercase" : "font-500 para-text text-dark"}
              >
                {brandName}
              </p>
              <div className={centered ? "mt-32" : "mt-25"}>
                <h2 className="font-500 large-text text-primary capitalize">{title}</h2>
                {subtitle && <p className="small-text text-gray font-400 mt-4">{subtitle}</p>}
              </div>
            </div>
            <div className="mt-25">{children}</div>
            {footer && <div className="mt-20">{footer}</div>}
          </div>
        </div>
      </div>
    </Container>
  ),
);

AuthLayout.displayName = "AuthLayout";

export default AuthLayout;
