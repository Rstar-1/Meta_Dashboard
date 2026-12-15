import React from "react";
import MainLayout from "../../../components/layout/sections/MainLayout";
import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import Modal from "../../../components/common/Modal";
import Fields from "../../../components/forms/Fields";
import { useHrCrud } from "../../../components/forms/sections/CrudForm";
import { formatDate } from "../../../utils";

const AdminHr = () => {
  const {
    isCompany,
    isOffers,
    isTrash,
    summaryKeys,
    stageCounts,
    offerModal,
    setOfferModal,
    offerNote,
    setOfferNote,
    offerBusy,
    handleSendOffer,
    offerCompany,
    ...layoutProps
  } = useHrCrud();

  return (
    <>
      <MainLayout
        {...layoutProps}
        filterDescription={isOffers ? "Filter offer letters by company" : "Filter candidates by company or stage"}
      >
        {!isCompany && !isOffers && !isTrash && (
          <div className="grid-cols-6 md-grid-cols-3 sm-grid-cols-2 gap-8 mb-12">
            {summaryKeys.map(({ key, label }) => (
              <div key={key} className="bg-white rounded-5 border-ec p-12">
                <p className="mini-text text-gray font-500">{label}</p>
                <h3 className="title-text font-600 text-dark mt-4">{stageCounts[key] || 0}</h3>
              </div>
            ))}
          </div>
        )}
      </MainLayout>

      {offerModal && (
        <Modal
          isOpen={Boolean(offerModal)}
          onClose={() => setOfferModal(null)}
          title={`Offer Letter — ${offerModal.fullName}`}
          size="md"
          footer={null}
        >
          <div className="p-16 flex flex-column gap-12">
            <div className="bg-forth rounded-5 border-ec p-16 flex flex-column gap-8">
              <div className="flex items-center justify-between bordb pb-8">
                <div>
                  <h4 className="mid-text font-600 text-dark">{offerCompany.companyName || offerModal.companyName}</h4>
                  <p className="mini-text text-gray">{[offerCompany.industry, offerCompany.address].filter(Boolean).join(" · ")}</p>
                </div>
                <Badge size="sm" theme={offerModal.stage === "Hired" ? "success" : "info"} text={offerModal.stage} />
              </div>
              <p className="small-text text-dark">Dear <strong>{offerModal.fullName}</strong>,</p>
              <p className="small-text text-gray">
                We are pleased to offer you the position of <strong className="text-dark">{offerModal.position}</strong> at{" "}
                <strong className="text-dark">{offerCompany.companyName || offerModal.companyName}</strong> with a monthly compensation of{" "}
                <strong className="text-dark">{offerModal.salaryLabel}</strong>.
              </p>
              {offerModal.offerSentAt && <p className="mini-text text-gray">Issued: {formatDate(offerModal.offerSentAt)}</p>}
              {offerCompany.signatoryName && (
                <p className="mini-text text-dark mt-4">
                  Authorized Signatory: <strong>{offerCompany.signatoryName}</strong>
                  {offerCompany.signatoryTitle ? ` (${offerCompany.signatoryTitle})` : ""}
                </p>
              )}
            </div>
            <Fields
              type="textarea"
              label="Offer Notes / Terms (Optional)"
              value={offerNote}
              onChange={(v) => setOfferNote(typeof v === "string" ? v : v?.target?.value ?? "")}
              placeholder="Joining instructions, probation period, benefits..."
            />
            <div className="flex items-center justify-end gap-8">
              <Button text="Print" version="v2" bg="forth" color="dark" onClick={() => window.print()} />
              {offerModal.stage !== "Hired" && (
                <Button text={offerBusy ? "Saving..." : "Send Offer"} version="v2" bg="primary" color="white" disabled={offerBusy} onClick={() => handleSendOffer(false)} />
              )}
              {offerModal.stage === "Offer Sent" && (
                <Button text={offerBusy ? "Updating..." : "Mark Hired"} version="v2" bg="success" color="white" disabled={offerBusy} onClick={() => handleSendOffer(true)} />
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
};

export default React.memo(AdminHr);
