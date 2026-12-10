
import React from "react";

const VERSION_CLASSES = {
  v0: "w-full",
  v1: "container mx-auto",
  v2: "container2",
  v3: "container3 mx-auto",
  v4: "p-10",
};

const Container = React.memo(
  React.forwardRef(function Container(
    {
      children,
      version = "v4",
      className = "",
      style,
      as: AsComponent = "section",
      Component: ComponentProp,
      ...props
    },
    ref
  ) {
    const Wrapper = ComponentProp || AsComponent;
    const containerClass = VERSION_CLASSES[version] || VERSION_CLASSES.v0;

    const hasBackground = style?.background || style?.backgroundImage;
    const hasHeight = style?.height;

    const innerStyle =
      hasBackground || hasHeight
        ? {
          ...(hasBackground && { background: "transparent" }),
          ...(hasHeight && { height: "100%" }),
        }
        : undefined;

    return (
      <Wrapper ref={ref} style={style} {...props}>
        <div className={`${containerClass} ${className}`.trim()} style={innerStyle}>
          {children}
        </div>
      </Wrapper>
    );
  })
);

Container.displayName = "Container";

export default Container;