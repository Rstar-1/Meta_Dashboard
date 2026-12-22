import React from "react";
import Icon from "../../components/common/Icon";
import Image from "../../components/common/Image";
import Button from "../../components/common/Button";
import Container from "../../components/common/Container";
import Skeleton from "../../components/common/Skeleton";
import FormBuilder from "../../components/forms/FormBuilder";
import {
    getUserProfileApi,
    updateProfileApi,
    getUserByIdApi,
    updateUserApi,
} from "../../api";
import { resetPasswordApi } from "../../api/endpoints/userApi";
import {
    getCurrentUser,
    setCurrentUser,
    resolveImagePath,
    fileToBase64,
    parseSocialArray,
    formatSocialArray,
    SOCIAL_HANDLES_CONFIG,
    showToast,
} from "../../utils";
import { useRoles } from "../../feature/roleSlice";
import { useUsers, setUsersDirectly, userApi } from "../../feature/userSlice";
import { useAuth, setAuthUser } from "../../feature/authSlice";

const PROFILE_TABS = [
    { id: "account", title: "Account Information", subtitle: "Change your information", icon: "Users" },
    { id: "address", title: "Address", subtitle: "Change your Address", icon: "MapPin" },
    { id: "social", title: "Social Media", subtitle: "Change your Media", icon: "Globe" },
    { id: "password", title: "Password", subtitle: "Change your Password", icon: "Lock" },
];

const ACCOUNT_FIELD_DEFS = [
    ["fullname", "Full Name", "Users", "e.g. Monir UX Designer", { validation: { required: true } }],
    ["email", "Email Address", "Mail", "e.g. monir@example.com", { type: "email", validation: { required: true, email: true } }],
    ["mobile", "Mobile Number", "Phone", "e.g. 9876543210", { type: "tel", validation: { required: true } }],
    ["roleName", "Assigned Role", "Shield", "", { disabled: true }],
];

const ADDRESS_FIELD_DEFS = [
    ["street", "Street Address / Line 1", "MapPin", "Street Number / Line 1", { validation: { required: true } }],
    ["apt", "Apt / House Number / Line 2", "Home", "Apt / House Number"],
    ["city", "City", "Building", "City", { validation: { required: true } }],
    ["state", "State / Region", "Map", "State", { validation: { required: true } }],
    ["pincode", "Pincode", "MapPin", "e.g. 400001"],
];

const SOCIAL_FIELD_DEFS = [
    ["website", "Website URL", "Globe", "e.g. ashmitavinyls.com"],
    ["gst", "GST Number", "Receipt", "e.g. 27AAAAA0000A1Z5"],
    ["instagram", "Instagram Profile / Handle", "Instagram", "e.g. ashmitaenterprises.co.in"],
    ["whatsapp", "WhatsApp Number / Link", "WhatsApp", "e.g. +91 9876543210 or ashmitaenterprises.co.in"],
    ["facebook", "Facebook Profile / Page", "FacebookCircle", "e.g. ashmitaenterprises.co.in"],
    ["youtube", "YouTube Channel / Handle", "YouTube", "e.g. ashmitaenterprises.co.in"],
    ["linkedin", "LinkedIn Profile / URL", "LinkedIn", "e.g. linkedin.com/company/ashmita"],
    ["twitter", "Twitter / X Profile", "Twitter", "e.g. @ashmitavinyls"],
];

const toFields = (defs, values = {}) =>
    defs.map(([name, label, icon, placeholder, extra]) => ({
        name,
        label,
        type: "text",
        icon,
        iconPosition: "left",
        placeholder,
        defaultValue: values[name] || "",
        ...extra,
    }));

const PASSWORD_FIELDS = toFields([
    ["currentPassword", "Current Password", "Lock", "Enter current password", { type: "password", validation: { required: true }, colSpan: 1 }],
    ["newPassword", "New Password", "Lock", "Enter new password (min 6 characters)", { type: "password", validation: { required: true, minLength: 6 }, colSpan: 1 }],
    ["confirmPassword", "Confirm New Password", "Lock", "Confirm your new password", { type: "password", validation: { required: true }, colSpan: 1 }],
]);

const EMPTY_ADDRESS = { street: "", apt: "", city: "", state: "", pincode: "" };

const isValidUser = (u) => Boolean(u && typeof u === "object" && (u._id || u.id || u.email || u.fullname));

const extractMediaField = (raw) => {
    const item = Array.isArray(raw) ? raw[0] : raw;
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object") return (item.url || item.src || item.path || item.secure_url || item.preview || "").trim();
    return "";
};

const extractImageValue = (u) =>
    extractMediaField(u?.image || u?.avatar || u?.profileImage || u?.profilePicture || u?.photo || "");

const extractAlternateLogoValue = (u) =>
    extractMediaField(u?.alternatelogo || u?.alternateLogo || "");

const unwrapUserPayload = (res) => {
    let data = res?.data !== undefined ? res.data : res;
    if (data?.data && typeof data.data === "object" && !Array.isArray(data.data)) data = data.data;
    if (data?.user && typeof data.user === "object") return data.user;
    return Array.isArray(data) ? data[0] : data;
};

const toAddressFields = (obj = {}) => ({
    street: obj.street || obj.line1 || "",
    apt: obj.apt || obj.line2 || "",
    city: obj.city || "",
    state: obj.state || "",
    pincode: obj.pincode || obj.pin || obj.zip || obj.postalCode || "",
});

const parseAddressString = (addrStr) => {
    if (!addrStr) return { ...EMPTY_ADDRESS };
    if (typeof addrStr === "object") return toAddressFields(addrStr);
    if (typeof addrStr !== "string") return { ...EMPTY_ADDRESS };

    const trimmed = addrStr.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
        try {
            return toAddressFields(JSON.parse(trimmed));
        } catch {
            // fallback to comma-separated parse
        }
    }

    const parts = trimmed.split(",").map((s) => s.trim());
    if (parts.length >= 5) {
        return {
            street: parts.slice(0, -4).join(", "),
            apt: parts[parts.length - 4] || "",
            city: parts[parts.length - 3] || "",
            state: parts[parts.length - 2] || "",
            pincode: parts[parts.length - 1] || "",
        };
    }
    if (parts.length === 4) {
        const last = parts[3];
        const isPin = /^\d{5,6}$/.test(last) || (/^[A-Za-z0-9\s-]{4,8}$/.test(last) && !isNaN(Number(last)));
        return isPin
            ? { street: parts[0] || "", apt: "", city: parts[1] || "", state: parts[2] || "", pincode: last || "" }
            : { street: parts[0] || "", apt: parts[1] || "", city: parts[2] || "", state: last || "", pincode: "" };
    }
    return { ...EMPTY_ADDRESS, street: parts[0] || "", city: parts[1] || "", state: parts[2] || "" };
};

const formatAddressString = (addr) => {
    if (!addr) return "";
    if (typeof addr === "string") return addr.trim();
    return [addr.street, addr.apt, addr.city, addr.state, addr.pincode]
        .map((s) => (s || "").trim())
        .filter(Boolean)
        .join(", ");
};

const normalizeAddressList = (addr) => {
    let list = [];
    if (Array.isArray(addr)) {
        list = addr;
    } else if (typeof addr === "string" && addr.trim()) {
        try {
            const parsed = JSON.parse(addr);
            list = Array.isArray(parsed) ? parsed : [addr];
        } catch {
            list = [addr];
        }
    }
    const cleaned = list.map((a) => (typeof a === "string" ? a : String(a || "")).trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : [""];
};

const normalizeSocialList = (social) => {
    if (Array.isArray(social)) return social;
    if (typeof social === "string" && social.trim()) {
        try {
            const parsed = JSON.parse(social);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    if (social && typeof social === "object") {
        return Object.entries(social).map(([k, v]) => ({ [k]: v }));
    }
    return [];
};

const SectionHeader = ({ title, subtitle, action }) => (
    <div className={`bg-white p-15 rounded-5${action ? " flex items-center justify-between" : ""}`}>
        <div>
            <div className="flex items-center gap-8">
                <span style={{ width: "3px", height: "22px", background: "var(--primary)" }} />
                <h3 className="title-text font-600 text-dark">{title}</h3>
            </div>
            <p className="small-text text-gray font-400 mt-3">{subtitle}</p>
        </div>
        {action}
    </div>
);

const MediaBannerCard = React.memo(({ src, alt, emptyText, hasValue, uploadTitle, removeTitle, onPick, onDelete }) => {
    const [failedSrc, setFailedSrc] = React.useState("");
    const imgFailed = Boolean(src) && failedSrc === src;

    return (
        <div className="w-full h-200 rounded-5 overflow-hidden relative bg-forth border-ec flex items-center justify-center">
            {src && !imgFailed ? (
                <Image
                    src={src}
                    alt={alt}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedSrc(src)}
                />
            ) : (
                <div className="flex flex-column items-center justify-center gap-6 text-gray">
                    <Icon name="Users" width="42" height="42" stroke="#94a3b8" />
                    <p className="mini-text text-gray font-400">{emptyText}</p>
                </div>
            )}
            <Button
                icon="Upload"
                type="button"
                onClick={onPick}
                title={uploadTitle}
                className="absolute bottom-0 right-0 rounded-30 m-5"
                version="icon"
            />
            {(hasValue || src) && (
                <Button
                    icon="Trash"
                    type="button"
                    bg="danger"
                    color="white"
                    onClick={onDelete}
                    title={removeTitle}
                    className="absolute top-0 right-0 rounded-30 m-5"
                    version="icon"
                />
            )}
        </div>
    );
});
MediaBannerCard.displayName = "MediaBannerCard";

const normalizeUserConfig = (raw) => {
    let list = raw;
    if (typeof list === "string" && list.trim()) {
        try {
            list = JSON.parse(list);
        } catch {
            list = [];
        }
    }
    if (Array.isArray(list)) {
        return list
            .filter((c) => c && typeof c === "object" && String(c.name || c.key || "").trim())
            .map((c) => ({
                name: String(c.name || c.key).trim(),
                value: Boolean(c.value === true || c.value === "true" || c.value === 1 || c.value === "1"),
            }));
    }
    if (list && typeof list === "object") {
        return Object.entries(list)
            .filter(([k]) => String(k).trim())
            .map(([k, v]) => ({ name: String(k).trim(), value: Boolean(v) }));
    }
    return [];
};

const AccountSection = React.memo(({
    profile,
    resolvedAvatar,
    resolvedAlternateLogo,
    onDeletePhoto,
    onDeleteAlternateLogo,
    onUpdateAccount,
    saving,
    fileInputRef,
    altLogoInputRef,
}) => {
    const accountFields = React.useMemo(
        () => [
            ...toFields(ACCOUNT_FIELD_DEFS, { ...profile, roleName: profile.roleName || "Admin" }),
            {
                name: "config",
                label: "Config",
                type: "bulk-inputs",
                colSpan: "full",
                cols: "3",
                showAdd: false,
                showHeaders: false,
                showRemove: false,
                firstInputName: "name",
                firstInputLabel: "Config Name",
                firstInputType: "label",
                secondInputName: "value",
                secondInputLabel: "Value",
                secondInputType: "switch",
                defaultValue: Array.isArray(profile.config) ? profile.config : [],
            },
        ],
        [profile]
    );

    return (
        <div>
            <SectionHeader
                title="Personal Informations"
                subtitle="Manage your personal details and keep your account up to date."
            />
            <div className="mt-8 bg-white p-15 rounded-5">
                <div className="grid-cols-2 sm-grid-cols-1 gap-12">
                    <MediaBannerCard
                        src={resolvedAvatar}
                        alt={profile.fullname || "User Profile"}
                        emptyText="No profile photo uploaded"
                        hasValue={Boolean(profile.image)}
                        uploadTitle="Upload profile photo"
                        removeTitle="Remove profile photo"
                        onPick={() => fileInputRef.current?.click()}
                        onDelete={onDeletePhoto}
                    />
                    <MediaBannerCard
                        src={resolvedAlternateLogo}
                        alt={`${profile.fullname || "User"} Alternate Logo`}
                        emptyText="No alternate logo uploaded"
                        hasValue={Boolean(profile.alternatelogo)}
                        uploadTitle="Upload alternate logo"
                        removeTitle="Remove alternate logo"
                        onPick={() => altLogoInputRef.current?.click()}
                        onDelete={onDeleteAlternateLogo}
                    />
                </div>

                <div className="mt-15 bg-forth p-20 rounded-5">
                    <FormBuilder
                        col="2"
                        smcol="1"
                        fields={accountFields}
                        onSubmit={onUpdateAccount}
                        submitType="json"
                        submitText={saving ? "Updating..." : "Update Account"}
                        buttonBg="primary"
                        buttonVersion="v2"
                        isSubmitting={saving}
                        buttonClassName="flex justify-start mt-20"
                    />
                </div>
            </div>
        </div>
    );
});
AccountSection.displayName = "AccountSection";

const PasswordSection = React.memo(({ onUpdatePassword, saving }) => (
    <div>
        <SectionHeader
            title="Change Password"
            subtitle="Ensure your account is using a secure and random password to stay protected."
        />
        <div className="mt-8 bg-white p-15 rounded-5">
            <div className="w-50 bg-forth p-20 rounded-5">
                <FormBuilder
                    col="1"
                    smcol="1"
                    fields={PASSWORD_FIELDS}
                    onSubmit={onUpdatePassword}
                    submitType="json"
                    submitText={saving ? "Updating Password..." : "Update Password"}
                    buttonBg="primary"
                    buttonVersion="v1"
                    isSubmitting={saving}
                    buttonClassName="mt-20"
                />
            </div>
        </div>
    </div>
));
PasswordSection.displayName = "PasswordSection";

let addressIdSeq = 0;
const toAddressItem = (addr, idx = 0) => ({
    _key: `addr_${idx}_${++addressIdSeq}`,
    ...parseAddressString(addr),
});

const AddressCard = React.memo(({ index, initialData, onFieldChange, onRemove, canRemove }) => {
    const fields = React.useMemo(() => toFields(ADDRESS_FIELD_DEFS, initialData), [initialData]);

    return (
        <div className="bg-forth py-10 px-15 rounded-5">
            {canRemove && (
                <div className="flex items-center justify-end">
                    <Button
                        type="button"
                        version="icon"
                        bg="transparent"
                        color="danger"
                        icon="Trash"
                        iconWidth="16"
                        iconHeight="16"
                        title="Remove Address"
                        onClick={() => onRemove(index)}
                    />
                </div>
            )}
            <FormBuilder
                col="1"
                smcol="1"
                fields={fields}
                showButton={false}
                showSubmitButton={false}
                onChange={(name, value, updatedForm) => onFieldChange(index, name, value, updatedForm)}
            />
        </div>
    );
});
AddressCard.displayName = "AddressCard";

const AddressSection = React.memo(({ profile, onUpdateAddress, saving }) => {
    const [addressList, setAddressList] = React.useState(() =>
        normalizeAddressList(profile.address).map((a, i) => toAddressItem(a, i))
    );
    const addressListRef = React.useRef(addressList);

    React.useEffect(() => {
        addressListRef.current = addressList;
    }, [addressList]);

    const handleAddAddress = React.useCallback(() => {
        const updated = [...addressListRef.current, toAddressItem({}, addressListRef.current.length)];
        addressListRef.current = updated;
        setAddressList(updated);
    }, []);

    const handleRemoveAddress = React.useCallback(
        async (idx) => {
            const nextList = addressListRef.current.filter((_, i) => i !== idx);
            const finalList = nextList.length > 0 ? nextList : [toAddressItem({}, 0)];
            addressListRef.current = finalList;
            setAddressList(finalList);
            await onUpdateAddress(finalList.map(formatAddressString).filter(Boolean));
        },
        [onUpdateAddress]
    );

    const handleFieldChange = React.useCallback((index, fieldName, value, updatedForm) => {
        if (addressListRef.current[index]) {
            addressListRef.current[index] = {
                ...addressListRef.current[index],
                ...(updatedForm || {}),
                [fieldName]: value,
            };
        }
    }, []);

    const handleSaveAllAddresses = React.useCallback(async () => {
        const currentList = addressListRef.current;
        for (let i = 0; i < currentList.length; i++) {
            const a = currentList[i];
            const hasAnyField = Boolean(a.street?.trim() || a.apt?.trim() || a.city?.trim() || a.state?.trim() || a.pincode?.trim());
            if (hasAnyField && (!a.street?.trim() || !a.city?.trim() || !a.state?.trim())) {
                showToast(`Please complete required fields (Street, City, State) in Address ${i + 1}`, "warning");
                return;
            }
        }
        await onUpdateAddress(currentList.map(formatAddressString).filter(Boolean));
    }, [onUpdateAddress]);

    return (
        <div>
            <SectionHeader
                title="Address Information"
                subtitle="Manage your residential street, apartment, city, state, and pincode information."
                action={<Button type="button" version="v2" bg="primary" icon="Plus" text="Add Address" onClick={handleAddAddress} />}
            />
            <div className="mt-8 bg-white p-15 rounded-5">
                <div className="grid-cols-2 sm-grid-cols-1 gap-12">
                    {addressList.map((addrObj, index) => (
                        <AddressCard
                            key={addrObj._key}
                            index={index}
                            initialData={addrObj}
                            onFieldChange={handleFieldChange}
                            onRemove={handleRemoveAddress}
                            canRemove={addressList.length > 1}
                        />
                    ))}
                </div>
                <div className="mt-20">
                    <Button type="button" version="v1" bg="primary" disabled={saving} onClick={handleSaveAllAddresses}>
                        {saving ? "Updating Address..." : "Update Address"}
                    </Button>
                </div>
            </div>
        </div>
    );
});
AddressSection.displayName = "AddressSection";

const SocialSection = React.memo(({ profile, onUpdateSocial, saving }) => {
    const parsedSocial = React.useMemo(() => parseSocialArray(profile.social), [profile.social]);
    const [formData, setFormData] = React.useState(parsedSocial);

    const activeSocialHandles = React.useMemo(
        () => SOCIAL_HANDLES_CONFIG.filter((item) => Boolean(String(formData[item.key] || "").trim())),
        [formData]
    );
    const socialFields = React.useMemo(() => toFields(SOCIAL_FIELD_DEFS, parsedSocial), [parsedSocial]);

    const handleFormChange = React.useCallback((name, value, allValues) => {
        setFormData((prev) => ({ ...prev, ...(allValues || {}), [name]: value }));
    }, []);

    const handleSubmit = React.useCallback(
        (values) => onUpdateSocial({ ...formData, ...(values || {}) }),
        [formData, onUpdateSocial]
    );

    return (
        <div>
            <SectionHeader
                title="Social Media & Business Links"
                subtitle="Manage your business website, GST registration, and social media handles."
            />
            <div className="mt-8 bg-white p-15 rounded-5">
                <div className="bg-forth p-20 rounded-5">
                    <FormBuilder
                        col="3"
                        smcol="1"
                        fields={socialFields}
                        onChange={handleFormChange}
                        onSubmit={handleSubmit}
                        submitType="json"
                        submitText={saving ? "Updating..." : "Update Social Media"}
                        buttonBg="primary"
                        buttonVersion="v2"
                        isSubmitting={saving}
                        buttonClassName="flex justify-start mt-20"
                    />
                </div>

                <div className="mt-35">
                    <div>
                        <h4 className="mid-text uppercase font-600 text-dark">Your Business</h4>
                        <div className="grid-cols-3 gap-12 py-20">
                            {formData.website ? (
                                <a
                                    href={formData.website.startsWith("http") ? formData.website : `https://${formData.website}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-12 pb-10 bordb"
                                >
                                    <div className="icon-lg text-white bg-primary rounded-5">
                                        <Icon name="Globe" width="22" height="22" stroke="white" />
                                    </div>
                                    <div className="w-80">
                                        <div className="flex items-center gap-6">
                                            <h6 className="font-600 text-dark headmini-text">{formData.website}</h6>
                                            <Icon name="ExternalLink" width="14" height="14" stroke="#94a3b8" />
                                        </div>
                                        <p className="mini-text text-gray font-400">Website</p>
                                    </div>
                                </a>
                            ) : (
                                <div className="p-15 text-gray mini-text italic">No website entered yet</div>
                            )}

                            {formData.gst && (
                                <div className="flex items-center gap-12 pb-10 bordb">
                                    <div className="icon-lg text-white bg-primary rounded-5">
                                        <Icon name="File" width="20" height="20" stroke="white" />
                                    </div>
                                    <div className="w-80">
                                        <h6 className="font-600 text-dark headmini-text">{formData.gst}</h6>
                                        <p className="mini-text text-gray font-400">GST Registration</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div>
                        <h4 className="mid-text uppercase font-600 text-dark">Social Handles</h4>
                        {activeSocialHandles.length > 0 ? (
                            <div className="grid-cols-3 gap-12 py-20">
                                {activeSocialHandles.map(({ key, label, icon, bgClass, getHref }) => {
                                    const val = String(formData[key] || "").trim();
                                    return (
                                        <a
                                            key={key}
                                            href={getHref(val)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-12 pb-10 bordb"
                                        >
                                            <div className={`icon-lg text-white ${bgClass} rounded-5`} style={{ flexShrink: 0 }}>
                                                <Icon name={icon} width="22" height="22" fill="white" />
                                            </div>
                                            <div className="w-80">
                                                <h6 className="font-600 text-dark headmini-text line-clamp1">{val}</h6>
                                                <p className="mini-text text-gray font-400">{label}</p>
                                            </div>
                                        </a>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="py-20 text-gray mini-text">
                                No social handles added yet. Enter your handles above and click Update Social Media.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
});
SocialSection.displayName = "SocialSection";

const CompleteProfileCard = React.memo(({ completionPercentage, isIdentityVerified, onVerify }) => (
    <div className="rounded-5 p-20 text-white relative overflow-hidden bg-primary">
        <div className="flex items-center gap-12">
            <div style={{ position: "relative", width: "64px", height: "64px", flexShrink: 0 }}>
                <svg width="64" height="64" viewBox="0 0 64 64" style={{ transform: "rotate(-90deg)" }}>
                    <circle cx="32" cy="32" r="26" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="5" fill="none" />
                    <circle
                        cx="32"
                        cy="32"
                        r="26"
                        stroke="#f59e0b"
                        strokeWidth="5"
                        strokeDasharray={163.36}
                        strokeDashoffset={163.36 - (163.36 * completionPercentage) / 100}
                        strokeLinecap="round"
                        fill="none"
                        style={{ transition: "stroke-dashoffset 0.6s ease" }}
                    />
                </svg>
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "700",
                        fontSize: "14px",
                    }}
                >
                    {completionPercentage}%
                </div>
            </div>
            <div>
                <h4 className="font-500 mid-text text-white capitalize">Complete profile</h4>
                <p className="font-400 mini-text text-white text-muted mt-3">
                    Complete your profile to unlock all features!
                </p>
            </div>
        </div>
        <Button
            type="button"
            version="v3"
            bg="white"
            color="primary"
            className="mt-12 font-500 rounded-full"
            onClick={onVerify}
            icon={isIdentityVerified ? "CheckCircle" : "Box"}
            text={isIdentityVerified ? "Identity Verified" : "Not Verified"}
        />
    </div>
));
CompleteProfileCard.displayName = "CompleteProfileCard";

const ProfileSkeleton = React.memo(() => (
    <Container version="v0" className="bg-forth" style={{ minHeight: "calc(100vh - 60px)" }}>
        <div className="flex md-flex-column sm-flex-column items-start gap-12 p-12">
            <div className="grid-cols-1 gap-12 w-25 md-w-full sm-w-full">
                <div className="bg-white rounded-5 p-20 border-ec">
                    <div className="flex items-center gap-12">
                        <Skeleton variant="circle" width="64px" height="64px" />
                        <div className="flex-1">
                            <Skeleton width="75%" height="16px" />
                            <Skeleton width="90%" height="12px" style={{ marginTop: "8px" }} />
                        </div>
                    </div>
                    <Skeleton width="100%" height="40px" borderRadius="20px" style={{ marginTop: "14px" }} />
                </div>
                <div className="bg-white rounded-5 p-12 border-ec">
                    <Skeleton width="45%" height="16px" />
                    <Skeleton width="65%" height="12px" style={{ marginTop: "6px" }} />
                    <div className="bg-forth p-12 rounded-5 mt-12 grid-cols-1 gap-10">
                        {[0, 1, 2, 3].map((idx) => (
                            <div key={idx} className="bg-white rounded-5 p-12 flex items-center gap-10">
                                <Skeleton width="38px" height="38px" borderRadius="6px" />
                                <div className="flex-1">
                                    <Skeleton width="60%" height="14px" />
                                    <Skeleton width="80%" height="11px" style={{ marginTop: "6px" }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div className="w-75 md-w-full sm-w-full grid-cols-1 gap-12">
                <div className="bg-white p-15 rounded-5 border-ec">
                    <Skeleton width="220px" height="20px" />
                    <Skeleton width="320px" height="12px" style={{ marginTop: "8px" }} />
                </div>
                <div className="bg-white p-20 rounded-5 border-ec">
                    <div className="flex items-center gap-14 mb-20">
                        <Skeleton variant="circle" width="76px" height="76px" />
                        <div className="flex items-center gap-10">
                            <Skeleton width="120px" height="38px" borderRadius="6px" />
                            <Skeleton width="90px" height="38px" borderRadius="6px" />
                        </div>
                    </div>
                    <div className="grid-cols-2 sm-grid-cols-1 gap-12">
                        {[0, 1, 2, 3].map((idx) => (
                            <div key={idx}>
                                <Skeleton width="35%" height="12px" />
                                <Skeleton width="100%" height="45px" borderRadius="8px" style={{ marginTop: "6px" }} />
                            </div>
                        ))}
                    </div>
                    <Skeleton width="160px" height="40px" borderRadius="20px" style={{ marginTop: "20px" }} />
                </div>
            </div>
        </div>
    </Container>
));
ProfileSkeleton.displayName = "ProfileSkeleton";

const Profile = () => {
    const { roles, getRoles, fetchRoles: fetchRolesList } = useRoles();
    const { users, resetPassword: resetPasswordUser, dispatch } = useUsers();
    const { user: authUser } = useAuth();

    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [activeTab, setActiveTab] = React.useState("account");
    const [previewImage, setPreviewImage] = React.useState("");
    const [previewAlternateLogo, setPreviewAlternateLogo] = React.useState("");

    const fileInputRef = React.useRef(null);
    const altLogoInputRef = React.useRef(null);
    const rolesRef = React.useRef(roles);
    const authUserRef = React.useRef(authUser);

    React.useEffect(() => {
        rolesRef.current = roles;
        authUserRef.current = authUser;
    }, [roles, authUser]);

    const [profile, setProfile] = React.useState({
        _id: "",
        id: "",
        fullname: "",
        email: "",
        mobile: "",
        image: "",
        alternatelogo: "",
        config: [],
        address: ["", ""],
        social: [],
        roleId: "",
        roleName: "Admin",
        isOtpVerified: false,
        isActive: true,
    });

    React.useEffect(() => {
        (fetchRolesList || getRoles)?.({ isDeleted: false, limit: 100 });
    }, [fetchRolesList, getRoles]);

    const normalizeUserData = React.useCallback((u) => {
        if (!u || typeof u !== "object") return null;

        const rawId = u.id || u._id?.$oid || u._id || "USR-001";
        const rawRoleObj = typeof u.roleId === "object" ? u.roleId : null;
        const targetRoleId = String(u.roleId?._id || u.roleId || "").toLowerCase();
        const matchedRole = (rolesRef.current || []).find(
            (r) => String(r._id || r.id).toLowerCase() === targetRoleId
        );

        return {
            _id: u._id || rawId,
            id: String(rawId),
            fullname: u.fullname || u.name || "",
            email: (u.email || "").toLowerCase().trim(),
            mobile: u.mobile || "",
            image: extractImageValue(u),
            alternatelogo: extractAlternateLogoValue(u),
            config: normalizeUserConfig(u.config),
            address: normalizeAddressList(u.address),
            social: normalizeSocialList(u.social),
            roleId: u.roleId?._id || u.roleId || matchedRole?._id || "",
            roleName: rawRoleObj?.rolename || matchedRole?.rolename || matchedRole?.name || u.rolename || u.role || "Admin",
            isOtpVerified: Boolean(u.isOtpVerified),
            isActive: u.isActive !== undefined ? Boolean(u.isActive) : true,
        };
    }, []);

    React.useEffect(() => {
        let active = true;

        (async () => {
            try {
                const cached = getCurrentUser();
                const reduxUser = authUserRef.current;
                let remoteUser = null;
                try {
                    remoteUser = unwrapUserPayload(await getUserProfileApi());
                } catch {
                    // fallback to getUserByIdApi below
                }

                const validRemote = isValidUser(remoteUser) ? remoteUser : null;
                let byIdUser = null;
                const lookupId = validRemote?._id || validRemote?.id || cached?._id || cached?.id || reduxUser?._id || reduxUser?.id;
                if (lookupId && (!validRemote || !extractImageValue(validRemote) || !extractAlternateLogoValue(validRemote))) {
                    try {
                        const parsed = unwrapUserPayload(await getUserByIdApi(lookupId));
                        if (isValidUser(parsed)) byIdUser = parsed;
                    } catch {
                        // keep remote/cached fallback
                    }
                }

                const avatarCleared = Boolean(cached?._avatarCleared && !extractImageValue(validRemote) && !extractImageValue(byIdUser));
                const resolvedImage = avatarCleared
                    ? ""
                    : extractImageValue(validRemote) || extractImageValue(byIdUser) || extractImageValue(cached) || extractImageValue(reduxUser) || "";
                const altLogoCleared = Boolean(cached?._altLogoCleared && !extractAlternateLogoValue(validRemote) && !extractAlternateLogoValue(byIdUser));
                const resolvedAltLogo = altLogoCleared
                    ? ""
                    : extractAlternateLogoValue(validRemote) || extractAlternateLogoValue(byIdUser) || extractAlternateLogoValue(cached) || extractAlternateLogoValue(reduxUser) || "";

                const normalized = normalizeUserData({
                    ...(cached || {}),
                    ...(reduxUser || {}),
                    ...(byIdUser || {}),
                    ...(validRemote || {}),
                    image: resolvedImage,
                    alternatelogo: resolvedAltLogo,
                });
                if (active && normalized) {
                    setProfile(normalized);
                    setPreviewImage(normalized.image || "");
                    setPreviewAlternateLogo(normalized.alternatelogo || "");
                    setCurrentUser({ ...normalized, avatar: normalized.image || "", alternatelogo: normalized.alternatelogo || "" });
                }
            } catch {
                if (active) showToast("Unable to load latest profile from server", "warning");
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [normalizeUserData]);

    const resolvedRoleName = React.useMemo(() => {
        if (roles?.length && profile.roleId) {
            const matched = roles.find((r) => String(r._id || r.id).toLowerCase() === String(profile.roleId).toLowerCase());
            if (matched?.rolename || matched?.name) return matched.rolename || matched.name;
        }
        return profile.roleName || "Admin";
    }, [roles, profile.roleId, profile.roleName]);

    const parsedSocial = React.useMemo(() => parseSocialArray(profile.social), [profile.social]);
    const hasGstNumber = Boolean(String(parsedSocial.gst || "").trim());

    const completionPercentage = React.useMemo(() => {
        const hasAccount = Boolean(profile.fullname?.trim() && profile.email?.trim() && profile.mobile?.trim() && (profile.image || previewImage));
        const hasAddress = Boolean(profile.address?.some((a) => {
            const parsed = parseAddressString(a);
            return Boolean(parsed.street?.trim() && parsed.city?.trim() && parsed.state?.trim());
        }));
        const hasAllSocial = Object.values(parsedSocial).every((val) => Boolean(String(val || "").trim()));
        return (hasAccount ? 40 : 0) + (hasAddress ? 30 : 0) + (hasAllSocial ? 30 : 0);
    }, [profile.fullname, profile.email, profile.mobile, profile.image, profile.address, previewImage, parsedSocial]);

    const saveProfilePatch = React.useCallback(
        async (patch, successMessage, failMessage, rawFile = null, fileField = "image") => {
            setSaving(true);
            try {
                const payload = {
                    id: profile.id,
                    fullname: profile.fullname,
                    email: profile.email,
                    mobile: profile.mobile,
                    image: profile.image || previewImage || "",
                    alternatelogo: profile.alternatelogo || previewAlternateLogo || "",
                    config: normalizeUserConfig(profile.config),
                    address: profile.address || ["", ""],
                    social: profile.social || [],
                    isOtpVerified: Boolean(profile.isOtpVerified),
                    isActive: Boolean(profile.isActive),
                    ...patch,
                };

                const buildFormData = (fileObj) => {
                    const fd = new FormData();
                    Object.entries(payload).forEach(([k, v]) => {
                        if (k === fileField && fileObj) fd.append(fileField, fileObj);
                        else if (Array.isArray(v) || (v && typeof v === "object")) fd.append(k, JSON.stringify(v));
                        else if (v !== undefined) fd.append(k, String(v));
                    });
                    return fd;
                };

                const saveByUserId = async () => {
                    const targetId = profile._id || profile.id;
                    return targetId ? unwrapUserPayload(await updateUserApi(targetId, payload)) : null;
                };

                let updated = null;
                try {
                    updated = unwrapUserPayload(await updateProfileApi(payload));
                } catch {
                    if (rawFile) {
                        try {
                            updated = unwrapUserPayload(await updateProfileApi(buildFormData(rawFile)));
                        } catch {
                            updated = await saveByUserId();
                        }
                    } else {
                        updated = await saveByUserId();
                    }
                }

                const validUpdated = isValidUser(updated) ? updated : null;
                const isClearingImg = patch?.image === "";
                const isClearingAlt = patch?.alternatelogo === "";
                const resolvedImg = isClearingImg ? "" : extractImageValue(validUpdated) || payload.image || "";
                const resolvedAlt = isClearingAlt ? "" : extractAlternateLogoValue(validUpdated) || payload.alternatelogo || "";
                const normalized = normalizeUserData({
                    ...profile,
                    ...payload,
                    ...(validUpdated || {}),
                    image: resolvedImg,
                    alternatelogo: resolvedAlt,
                });
                const merged = normalized
                    ? {
                        ...normalized,
                        image: resolvedImg,
                        alternatelogo: resolvedAlt,
                        avatar: resolvedImg,
                        _avatarCleared: isClearingImg,
                        _altLogoCleared: isClearingAlt,
                        rolename: normalized.roleName || profile.roleName || "Admin",
                        role: String(normalized.roleName || profile.roleName || "Admin").toLowerCase(),
                    }
                    : null;

                if (merged) {
                    setProfile(merged);
                    setPreviewImage(isClearingImg ? "" : resolvedImg);
                    setPreviewAlternateLogo(isClearingAlt ? "" : resolvedAlt);
                    setCurrentUser(merged);
                    dispatch?.(setAuthUser(merged));
                    dispatch?.(userApi.util.invalidateTags(["User", "Auth"]));
                    if (Array.isArray(users) && users.length > 0) {
                        const mIds = [merged._id, merged.id].filter(Boolean).map(String);
                        const mEmail = String(merged.email || "").toLowerCase().trim();
                        dispatch?.(
                            setUsersDirectly(
                                users.map((u) => {
                                    const uIds = [u._id, u.id].filter(Boolean).map(String);
                                    const uEmail = String(u.email || "").toLowerCase().trim();
                                    const isSame = uIds.some((id) => mIds.includes(id)) || (mEmail && uEmail === mEmail);
                                    return isSame ? { ...u, ...merged, image: resolvedImg, alternatelogo: resolvedAlt, avatar: resolvedImg } : u;
                                })
                            )
                        );
                    }
                }
                showToast(successMessage, "success");
            } catch (err) {
                showToast(err?.message || failMessage, "danger");
            } finally {
                setSaving(false);
            }
        },
        [profile, previewImage, previewAlternateLogo, normalizeUserData, dispatch, users]
    );

    const handleMediaUpload = React.useCallback(
        async (field, e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const isAlt = field === "alternatelogo";
            try {
                const base64 = await fileToBase64(file);
                if (isAlt) setPreviewAlternateLogo(base64);
                else setPreviewImage(base64);
                setProfile((prev) => ({ ...prev, [field]: base64 }));
                await saveProfilePatch(
                    { [field]: base64 },
                    isAlt ? "Alternate logo updated!" : "Profile photo updated!",
                    isAlt ? "Failed to save alternate logo" : "Failed to save profile photo",
                    file,
                    field
                );
            } catch {
                showToast("Failed to process image file", "danger");
            }
        },
        [saveProfilePatch]
    );

    const handleMediaDelete = React.useCallback(
        async (field, inputRef) => {
            const isAlt = field === "alternatelogo";
            if (isAlt) setPreviewAlternateLogo("");
            else setPreviewImage("");
            setProfile((prev) => ({ ...prev, [field]: "" }));
            if (inputRef.current) inputRef.current.value = "";
            await saveProfilePatch(
                { [field]: "" },
                isAlt ? "Alternate logo removed!" : "Profile photo removed!",
                isAlt ? "Failed to remove alternate logo" : "Failed to remove profile photo"
            );
        },
        [saveProfilePatch]
    );

    const handlePhotoUpload = React.useCallback((e) => handleMediaUpload("image", e), [handleMediaUpload]);
    const handleAlternateLogoUpload = React.useCallback((e) => handleMediaUpload("alternatelogo", e), [handleMediaUpload]);
    const handleDeletePhoto = React.useCallback(() => handleMediaDelete("image", fileInputRef), [handleMediaDelete]);
    const handleDeleteAlternateLogo = React.useCallback(() => handleMediaDelete("alternatelogo", altLogoInputRef), [handleMediaDelete]);

    const handleUpdateAccount = React.useCallback(
        (formData) =>
            saveProfilePatch(
                {
                    fullname: (formData.fullname || "").trim(),
                    email: (formData.email || "").toLowerCase().trim(),
                    mobile: (formData.mobile || "").trim(),
                    config: normalizeUserConfig(formData.config),
                },
                "Account details updated successfully!",
                "Failed to update account details"
            ),
        [saveProfilePatch]
    );

    const handleUpdatePassword = React.useCallback(
        async (formData) => {
            const currentPassword = (formData.currentPassword || "").trim();
            const newPassword = (formData.newPassword || "").trim();
            const confirmPassword = (formData.confirmPassword || "").trim();

            if (!currentPassword) return showToast("Current password is required", "danger");
            if (!newPassword) return showToast("New password is required", "danger");
            if (newPassword.length < 6) return showToast("New password must be at least 6 characters", "danger");
            if (newPassword === currentPassword) return showToast("New password cannot be the same as current password", "danger");
            if (newPassword !== confirmPassword) return showToast("New passwords do not match", "danger");

            setSaving(true);
            try {
                const payload = {
                    id: profile._id || profile.id,
                    userId: profile.id || profile._id,
                    email: profile.email || undefined,
                    mobile: profile.mobile || undefined,
                    currentPassword,
                    password: newPassword,
                };
                if (typeof resetPasswordUser === "function") await resetPasswordUser(payload).unwrap();
                else await resetPasswordApi(payload);
                showToast("Password updated successfully!", "success");
                setActiveTab("account");
            } catch (err) {
                showToast(err?.message || (typeof err === "string" ? err : "Failed to change password"), "danger");
            } finally {
                setSaving(false);
            }
        },
        [profile._id, profile.id, profile.email, profile.mobile, resetPasswordUser]
    );

    const handleUpdateAddress = React.useCallback(
        (addressData) => {
            let addressArray = [];
            if (Array.isArray(addressData)) {
                addressArray = addressData.map((a) => (typeof a === "string" ? a.trim() : formatAddressString(a))).filter(Boolean);
            } else if (addressData && typeof addressData === "object") {
                addressArray = [formatAddressString(addressData)].filter(Boolean);
            } else if (typeof addressData === "string" && addressData.trim()) {
                addressArray = [addressData.trim()];
            }
            return saveProfilePatch({ address: addressArray }, "Address updated successfully!", "Failed to update address");
        },
        [saveProfilePatch]
    );

    const handleUpdateSocial = React.useCallback(
        (socialData) =>
            saveProfilePatch(
                { social: formatSocialArray(socialData) },
                "Social media details updated successfully!",
                "Failed to update social media details"
            ),
        [saveProfilePatch]
    );

    const handleVerifyIdentity = React.useCallback(() => {
        if (hasGstNumber) {
            showToast("Identity is verified via GST Number!", "success");
        } else {
            setActiveTab("social");
            showToast("Add your GST Number in the Social Media tab to verify your identity.", "warning");
        }
    }, [hasGstNumber]);

    const accountProfile = React.useMemo(() => ({ ...profile, roleName: resolvedRoleName }), [profile, resolvedRoleName]);
    const resolvedAvatar = React.useMemo(() => resolveImagePath(previewImage || profile.image || ""), [previewImage, profile.image]);
    const resolvedAlternateLogo = React.useMemo(
        () => resolveImagePath(previewAlternateLogo || profile.alternatelogo || ""),
        [previewAlternateLogo, profile.alternatelogo]
    );

    if (loading) return <ProfileSkeleton />;

    return (
        <Container version="v0" className="bg-forth" style={{ height: "calc(100vh - 60px)" }}>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: "none" }} />
            <input ref={altLogoInputRef} type="file" accept="image/*" onChange={handleAlternateLogoUpload} style={{ display: "none" }} />

            <div className="flex items-start gap-12 p-12">
                <div className="grid-cols-1 gap-12 w-25">
                    <CompleteProfileCard
                        completionPercentage={completionPercentage}
                        isIdentityVerified={hasGstNumber}
                        onVerify={handleVerifyIdentity}
                    />

                    <div className="p-12 bg-white rounded-5 grid-cols-1">
                        <h5 className="mid-text capitalize font-600 text-dark">Profile INFO</h5>
                        <p className="mini-text capitalize font-400 text-gray">Manage your personal details.</p>
                        <div className="bg-forth p-12 rounded-5 mt-8">
                            {PROFILE_TABS.map((tab) => {
                                const isActive = activeTab === tab.id;
                                return (
                                    <div
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`flex items-center justify-between rounded-5 p-15 cursor-pointer ${isActive ? "bg-white" : "bordb"}`}
                                    >
                                        <div className="flex items-center gap-10">
                                            <div className={`icon-lg ${isActive ? "bg-forth" : "bg-forth border-ec"} rounded-5`}>
                                                <Icon name={tab.icon} width="17" height="17" stroke="currentColor" className="flex" />
                                            </div>
                                            <div>
                                                <h5 className="headmini-text text-dark font-600">{tab.title}</h5>
                                                <p className="mini-text text-gray font-400">{tab.subtitle}</p>
                                            </div>
                                        </div>
                                        <Icon name="ChevronRight" width="20" height="20" stroke="#94a3b8" />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="w-75">
                    {activeTab === "account" && (
                        <AccountSection
                            profile={accountProfile}
                            resolvedAvatar={resolvedAvatar}
                            resolvedAlternateLogo={resolvedAlternateLogo}
                            onDeletePhoto={handleDeletePhoto}
                            onDeleteAlternateLogo={handleDeleteAlternateLogo}
                            onUpdateAccount={handleUpdateAccount}
                            saving={saving}
                            fileInputRef={fileInputRef}
                            altLogoInputRef={altLogoInputRef}
                        />
                    )}
                    {activeTab === "social" && (
                        <SocialSection
                            key={JSON.stringify(profile.social || [])}
                            profile={profile}
                            onUpdateSocial={handleUpdateSocial}
                            saving={saving}
                        />
                    )}
                    {activeTab === "password" && <PasswordSection onUpdatePassword={handleUpdatePassword} saving={saving} />}
                    {activeTab === "address" && (
                        <AddressSection
                            key={(profile.address || []).join("|")}
                            profile={profile}
                            onUpdateAddress={handleUpdateAddress}
                            saving={saving}
                        />
                    )}
                </div>
            </div>
        </Container>
    );
};

export default React.memo(Profile);
