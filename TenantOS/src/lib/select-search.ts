import * as React from "react";

function getOptionLabel(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getOptionLabel).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getOptionLabel(node.props.children);
  }
  return "";
}

export function filterSelectOptions(
  children: React.ReactNode,
  search: string,
): { children: React.ReactNode; count: number } {
  let count = 0;
  const filtered = React.Children.map(children, (child) => {
    if (!React.isValidElement<{ value?: unknown; children?: React.ReactNode }>(child)) {
      return child;
    }

    if (child.props.value !== undefined) {
      const label = getOptionLabel(child.props.children);
      if (label.toLocaleLowerCase().startsWith(search)) {
        count += 1;
        return child;
      }
      return null;
    }

    if (child.props.children === undefined) return child;
    const nested = filterSelectOptions(child.props.children, search);
    count += nested.count;
    if (search && nested.count === 0) return null;

    return React.cloneElement(child as React.ReactElement<{ children?: React.ReactNode }>, {
      children: nested.children,
    });
  });

  return { children: filtered, count };
}
