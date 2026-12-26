import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import CampaignRedirect from "./CampaignRedirect";

function Destination() {
  const { pathname, search, hash } = useLocation();
  return <output>{pathname + search + hash}</output>;
}

afterEach(cleanup);

it.each([
  ["/formations/vtc", "", ""],
  ["/formations/vtc", "?utm_source=google&utm_medium=cpc&gclid=synthetic-local#sessions", "?utm_source=google&utm_medium=cpc&gclid=synthetic-local#sessions"],
  ["/formations/taxi", "?email=essai%40example.com&token=secret&gclid=synthetic-local#access_token=prive", "?gclid=synthetic-local"],
  ["/formations/vmdtr", "?utm_source=essai%40example.com&phone=0639980001#programme", "#programme"],
  ["/audit-rentabilite", "?utm_campaign=taxi&message=prive#outil", "?utm_campaign=taxi#outil"],
  ["/audit-rentabilite", "#sessions", ""],
  ["/formation-accessibilite-pmr", "#demande", "#demande"],
  ["/formation-accessibilite-pmr", "?nom=exemple#demande?telephone=0639980001", ""],
])("redirige vers %s en filtrant les paramètres et la section %s", async (to, query, expected) => {
  render(
    <MemoryRouter initialEntries={["/ancienne-page" + query]}>
      <Routes>
        <Route path="/ancienne-page" element={<CampaignRedirect to={to} />} />
        <Route path={to} element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  );
  expect((await screen.findByRole("status")).textContent).toBe(to + expected);
});
