import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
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

const extractImageValue = (u) => {
    const raw = u?.image || u?.avatar || u?.profileImage || u?.profilePicture || u?.photo || "";
    const item = Array.isArray(raw) ? raw[0] : raw;
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object") return (item.url || item.src || item.path || item.secure_url || item.preview || "").trim();
    return "";
};

const unwrapUserPayload = (res) => {
    let data = res?.data !== undefined ? res.data : res;
    if (data?.data && typeof data.data === "object" && !Array.isArray(data.data)) data = data.data;
    if (data?.user && typeof data.user === "object") return data.user;
    return Array.isArray(data) ? data[0] : data;
};

// Navigation tabs array requested for mapping
const PROFILE_TABS = [
    {
        id: "account",
        title: "Account Information",
        subtitle: "Change your information",
        icon: (
            <Icon name="Users" width="17" height="17" stroke="currentColor" className="flex" />
        ),
    },
    {
        id: "address",
        title: "Address",
        subtitle: "Change your Address",
        icon: <Icon name="MapPin" width="17" height="17" stroke="currentColor" className="flex" />,
    },
    {
        id: "social",
        title: "Social Media",
        subtitle: "Change your Media",
        icon: <Icon name="Globe" width="17" height="17" stroke="currentColor" className="flex" />,
    },
    {
        id: "password",
        title: "Password",
        subtitle: "Change your Password",
        icon: <Icon name="Lock" width="17" height="17" stroke="currentColor" />,
    },
];

/**
 * Address serialization helpers
 * Parses stored single string into form fields and converts form fields into a single string
 */
const parseAddressString = (addrStr) => {
    if (!addrStr || typeof addrStr !== "string") {
        if (typeof addrStr === "object" && addrStr !== null) {
            return {
                street: addrStr.street || addrStr.line1 || "",
                apt: addrStr.apt || addrStr.line2 || "",
                city: addrStr.city || "",
                state: addrStr.state || "",
                pincode: addrStr.pincode || addrStr.pin || addrStr.zip || addrStr.postalCode || "",
            };
        }
        return { street: "", apt: "", city: "", state: "", pincode: "" };
    }
    const trimmed = addrStr.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
        try {
            const obj = JSON.parse(trimmed);
            return {
                street: obj.street || obj.line1 || "",
                apt: obj.apt || obj.line2 || "",
                city: obj.city || "",
                state: obj.state || "",
                pincode: obj.pincode || obj.pin || obj.zip || obj.postalCode || "",
            };
        } catch {
            // fallback to comma-separated parse
        }
    }
    const parts = trimmed.split(",").map((s) => s.trim());
    if (parts.length >= 5) {
        return {
            street: parts.slice(0, parts.length - 4).join(", "),
            apt: parts[parts.length - 4] || "",
            city: parts[parts.length - 3] || "",
            state: parts[parts.length - 2] || "",
            pincode: parts[parts.length - 1] || "",
        };
    }
    if (parts.length === 4) {
        const lastPart = parts[parts.length - 1];
        if (/^\d{5,6}$/.test(lastPart) || (/^[A-Za-z0-9\s-]{4,8}$/.test(lastPart) && !isNaN(Number(lastPart)))) {
            return {
                street: parts[0] || "",
                apt: "",
                city: parts[1] || "",
                state: parts[2] || "",
                pincode: parts[3] || "",
            };
        }
        return {
            street: parts[0] || "",
            apt: parts[1] || "",
            city: parts[2] || "",
            state: parts[3] || "",
            pincode: "",
        };
    }
    if (parts.length === 3) {
        return {
            street: parts[0] || "",
            apt: "",
            city: parts[1] || "",
            state: parts[2] || "",
            pincode: "",
        };
    }
    if (parts.length === 2) {
        return {
            street: parts[0] || "",
            apt: "",
            city: parts[1] || "",
            state: "",
            pincode: "",
        };
    }
    return {
        street: parts[0] || "",
        apt: "",
        city: "",
        state: "",
        pincode: "",
    };
};

const formatAddressString = (addr) => {
    if (!addr) return "";
    if (typeof addr === "string") return addr.trim();
    const { street = "", apt = "", city = "", state = "", pincode = "" } = addr;
    return [street, apt, city, state, pincode]
        .map((s) => (s || "").trim())
        .filter(Boolean)
        .join(", ");
};

/**
 * 1. Account Information Section (Personal Details, Avatar, Role)
 */
const AccountSection = React.memo(
    ({
        profile,
        resolvedAvatar,
        onDeletePhoto,
        onUpdateAccount,
        saving,
        fileInputRef,
    }) => {
        const [avatarFailed, setAvatarFailed] = useState(false);
        useEffect(() => {
            setAvatarFailed(false);
        }, [resolvedAvatar]);

        const accountFields = useMemo(
            () => [
                {
                    name: "fullname",
                    label: "Full Name",
                    type: "text",
                    icon: "Users",
                    iconPosition: "left",
                    placeholder: "e.g. Monir UX Designer",
                    defaultValue: profile.fullname || "",
                    validation: { required: true },
                },
                {
                    name: "email",
                    label: "Email Address",
                    type: "email",
                    icon: "Mail",
                    iconPosition: "left",
                    placeholder: "e.g. monir@example.com",
                    defaultValue: profile.email || "",
                    validation: { required: true, email: true },
                },
                {
                    name: "mobile",
                    label: "Mobile Number",
                    type: "tel",
                    icon: "Phone",
                    iconPosition: "left",
                    placeholder: "e.g. 9876543210",
                    defaultValue: profile.mobile || "",
                    validation: { required: true },
                },
                {
                    name: "roleName",
                    label: "Assigned Role",
                    type: "text",
                    icon: "Shield",
                    iconPosition: "left",
                    defaultValue: profile.roleName || "Admin",
                    disabled: true,
                },
            ],
            [profile.fullname, profile.email, profile.mobile, profile.roleName]
        );

        return (
            <div>
                <div className="bg-white p-15 rounded-5">
                    <div className="flex items-center gap-8">
                        <span style={{ width: "3px", height: "22px", background: "var(--primary)" }} />
                        <h3 className="title-text font-600 text-dark">Personal Informations</h3>
                    </div>
                    <p className="small-text text-gray font-400 mt-3">
                        Manage your personal details and keep your account up to date.
                    </p>
                </div>

                <div className="mt-8 bg-white p-15 rounded-5">
                    <div className="w-full h-200 rounded-5 overflow-hidden relative bg-forth border-ec flex items-center justify-center">
                        {resolvedAvatar && !avatarFailed ? (
                            <Image
                                src={resolvedAvatar}
                                alt={profile.fullname || "User Profile"}
                                className="w-full h-full object-contain"
                                referrerPolicy="no-referrer"
                                onError={() => setAvatarFailed(true)}
                            />
                        ) : (
                            <div className="flex flex-column items-center justify-center gap-6 text-gray">
                                <Icon name="Users" width="42" height="42" stroke="#94a3b8" />
                                <p className="mini-text text-gray font-400">No profile photo uploaded</p>
                            </div>
                        )}
                        <Button
                            icon='Upload'
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            title="Upload photo"
                            className='absolute bottom-0 right-0 rounded-30 m-5'
                            version='icon'
                        />
                        {(profile.image || resolvedAvatar) && (
                            <Button
                                icon='Trash'
                                type="button"
                                bg="danger"
                                color="white"
                                onClick={onDeletePhoto}
                                title="Remove photo"
                                className='absolute top-0 right-0 rounded-30 m-5'
                                version='icon'
                            />
                        )}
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
    }
);
AccountSection.displayName = "AccountSection";

/**
 * 2. Password Change Section
 */
const PasswordSection = React.memo(({ onUpdatePassword, saving }) => {
    const passwordFields = useMemo(
        () => [
            {
                name: "currentPassword",
                label: "Current Password",
                type: "password",
                icon: "Lock",
                iconPosition: "left",
                placeholder: "Enter current password",
                validation: { required: true },
                colSpan: 1,
            },
            {
                name: "newPassword",
                label: "New Password",
                type: "password",
                icon: "Lock",
                iconPosition: "left",
                placeholder: "Enter new password (min 6 characters)",
                validation: { required: true, minLength: 6 },
                colSpan: 1,
            },
            {
                name: "confirmPassword",
                label: "Confirm New Password",
                type: "password",
                icon: "Lock",
                iconPosition: "left",
                placeholder: "Confirm your new password",
                validation: { required: true },
                colSpan: 1,
            },
        ],
        []
    );

    return (
        <div>
            <div className="bg-white p-15 rounded-5">
                <div className="flex items-center gap-8">
                    <span style={{ width: "3px", height: "22px", background: "var(--primary)" }} />
                    <h3 className="title-text font-600 text-dark">Change Password</h3>
                </div>
                <p className="small-text text-gray font-400 mt-3">
                    Ensure your account is using a secure and random password to stay protected.
                </p>
            </div>
            <div className="mt-8 bg-white p-15 rounded-5">
                <div className="w-50 bg-forth p-20 rounded-5">
                    <FormBuilder
                        col="1"
                        smcol="1"
                        fields={passwordFields}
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
    );
});
PasswordSection.displayName = "PasswordSection";

/**
 * 3. Address Section
 */
let addressIdSeq = 0;
const toAddressItem = (addr, idx = 0) => {
    const parsed = parseAddressString(addr);
    return {
        _key: `addr_${idx}_${++addressIdSeq}`,
        ...parsed,
    };
};

const AddressCard = React.memo(({ index, initialData, onFieldChange, onRemove, canRemove }) => {
    const fields = useMemo(
        () => [
            {
                name: "street",
                label: "Street Address / Line 1",
                type: "text",
                icon: "MapPin",
                iconPosition: "left",
                placeholder: "Street Number / Line 1",
                defaultValue: initialData?.street || "",
                validation: { required: true },
            },
            {
                name: "apt",
                label: "Apt / House Number / Line 2",
                type: "text",
                icon: "Home",
                iconPosition: "left",
                placeholder: "Apt / House Number",
                defaultValue: initialData?.apt || "",
            },
            {
                name: "city",
                label: "City",
                type: "text",
                icon: "Building",
                iconPosition: "left",
                placeholder: "City",
                defaultValue: initialData?.city || "",
                validation: { required: true },
            },
            {
                name: "state",
                label: "State / Region",
                type: "text",
                icon: "Map",
                iconPosition: "left",
                placeholder: "State",
                defaultValue: initialData?.state || "",
                validation: { required: true },
            },
            {
                name: "pincode",
                label: "Pincode",
                type: "text",
                icon: "MapPin",
                iconPosition: "left",
                placeholder: "e.g. 400001",
                defaultValue: initialData?.pincode || "",
            },
        ],
        [initialData]
    );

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
                onChange={(name, value, updatedForm) =>
                    onFieldChange(index, name, value, updatedForm)
                }
            />
        </div>
    );
});
AddressCard.displayName = "AddressCard";

const AddressSection = React.memo(({ profile, onUpdateAddress, saving }) => {
    const rawAddresses = useMemo(() => {
        if (Array.isArray(profile.address) && profile.address.length > 0) {
            const list = profile.address
                .map((a) => (typeof a === "string" ? a : String(a || "")).trim())
                .filter(Boolean);
            return list.length > 0 ? list : [""];
        }
        return [""];
    }, [profile.address]);

    const [addressList, setAddressList] = useState(() =>
        rawAddresses.map((a, i) => toAddressItem(a, i))
    );

    const addressListRef = useRef(addressList);

    useEffect(() => {
        addressListRef.current = addressList;
    }, [addressList]);

    const handleAddAddress = useCallback(() => {
        const newItem = toAddressItem({}, addressListRef.current.length);
        const updated = [...addressListRef.current, newItem];
        addressListRef.current = updated;
        setAddressList(updated);
    }, []);

    const handleRemoveAddress = useCallback(
        async (idx) => {
            const nextList = addressListRef.current.filter((_, i) => i !== idx);
            const finalList = nextList.length > 0 ? nextList : [toAddressItem({}, 0)];
            addressListRef.current = finalList;
            setAddressList(finalList);

            const stringArray = finalList.map(formatAddressString).filter(Boolean);
            await onUpdateAddress(stringArray);
        },
        [onUpdateAddress]
    );

    const handleFieldChange = useCallback((index, fieldName, value, updatedForm) => {
        if (addressListRef.current[index]) {
            addressListRef.current[index] = {
                ...addressListRef.current[index],
                ...(updatedForm || {}),
                [fieldName]: value,
            };
        }
    }, []);

    const handleSaveAllAddresses = useCallback(async () => {
        const currentList = addressListRef.current;
        for (let i = 0; i < currentList.length; i++) {
            const a = currentList[i];
            const hasAnyField = Boolean(
                a.street?.trim() ||
                a.apt?.trim() ||
                a.city?.trim() ||
                a.state?.trim() ||
                a.pincode?.trim()
            );
            if (hasAnyField && (!a.street?.trim() || !a.city?.trim() || !a.state?.trim())) {
                showToast(`Please complete required fields (Street, City, State) in Address ${i + 1}`, "warning");
                return;
            }
        }

        const stringArray = currentList.map(formatAddressString).filter(Boolean);
        await onUpdateAddress(stringArray);
    }, [onUpdateAddress]);

    return (
        <div>
            <div className="bg-white p-15 rounded-5 flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-8">
                        <span style={{ width: "3px", height: "22px", background: "var(--primary)" }} />
                        <h3 className="title-text font-600 text-dark">Address Information</h3>
                    </div>
                    <p className="small-text text-gray font-400 mt-3">
                        Manage your residential street, apartment, city, state, and pincode information.
                    </p>
                </div>
                <Button
                    type="button"
                    version="v2"
                    bg="primary"
                    icon="Plus"
                    text="Add Address"
                    onClick={handleAddAddress}
                />
            </div>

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
                    <Button
                        type="button"
                        version="v1"
                        bg="primary"
                        disabled={saving}
                        onClick={handleSaveAllAddresses}
                    >
                        {saving ? "Updating Address..." : "Update Address"}
                    </Button>
                </div>
            </div>
        </div>
    );
});
AddressSection.displayName = "AddressSection";

/**
 * 4. Social Media & Business Handles Section
 */
const SocialSection = React.memo(({ profile, onUpdateSocial, saving }) => {
    const parsedSocial = useMemo(() => parseSocialArray(profile.social), [profile.social]);
    const [formData, setFormData] = useState(parsedSocial);

    const activeSocialHandles = useMemo(
        () => SOCIAL_HANDLES_CONFIG.filter((item) => Boolean(String(formData[item.key] || "").trim())),
        [formData]
    );

    const socialFields = useMemo(
        () => [
            {
                name: "website",
                label: "Website URL",
                type: "text",
                icon: "Globe",
                iconPosition: "left",
                placeholder: "e.g. ashmitavinyls.com",
                defaultValue: parsedSocial.website || "",
            },
            {
                name: "gst",
                label: "GST Number",
                type: "text",
                icon: "Receipt",
                iconPosition: "left",
                placeholder: "e.g. 27AAAAA0000A1Z5",
                defaultValue: parsedSocial.gst || "",
            },
            {
                name: "instagram",
                label: "Instagram Profile / Handle",
                type: "text",
                icon: "Instagram",
                iconPosition: "left",
                placeholder: "e.g. ashmitaenterprises.co.in",
                defaultValue: parsedSocial.instagram || "",
            },
            {
                name: "whatsapp",
                label: "WhatsApp Number / Link",
                type: "text",
                icon: "WhatsApp",
                iconPosition: "left",
                placeholder: "e.g. +91 9876543210 or ashmitaenterprises.co.in",
                defaultValue: parsedSocial.whatsapp || "",
            },
            {
                name: "facebook",
                label: "Facebook Profile / Page",
                type: "text",
                icon: "FacebookCircle",
                iconPosition: "left",
                placeholder: "e.g. ashmitaenterprises.co.in",
                defaultValue: parsedSocial.facebook || "",
            },
            {
                name: "youtube",
                label: "YouTube Channel / Handle",
                type: "text",
                icon: "YouTube",
                iconPosition: "left",
                placeholder: "e.g. ashmitaenterprises.co.in",
                defaultValue: parsedSocial.youtube || "",
            },
            {
                name: "linkedin",
                label: "LinkedIn Profile / URL",
                type: "text",
                icon: "LinkedIn",
                iconPosition: "left",
                placeholder: "e.g. linkedin.com/company/ashmita",
                defaultValue: parsedSocial.linkedin || "",
            },
            {
                name: "twitter",
                label: "Twitter / X Profile",
                type: "text",
                icon: "Twitter",
                iconPosition: "left",
                placeholder: "e.g. @ashmitavinyls",
                defaultValue: parsedSocial.twitter || "",
            },
        ],
        [parsedSocial]
    );

    const handleFormChange = useCallback((name, value, allValues) => {
        setFormData((prev) => ({
            ...prev,
            ...(allValues || {}),
            [name]: value,
        }));
    }, []);

    const handleSubmit = useCallback(
        async (values) => {
            await onUpdateSocial({ ...formData, ...(values || {}) });
        },
        [formData, onUpdateSocial]
    );

    return (
        <div>
            <div className="bg-white p-15 rounded-5">
                <div className="flex items-center gap-8">
                    <span style={{ width: "3px", height: "22px", background: "var(--primary)" }} />
                    <h3 className="title-text font-600 text-dark">Social Media & Business Links</h3>
                </div>
                <p className="small-text text-gray font-400 mt-3">
                    Manage your business website, GST registration, and social media handles.
                </p>
            </div>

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
                                    <div
                                        className="icon-lg text-white bg-primary rounded-5"
                                    >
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
                                <div
                                    className="flex items-center gap-12 pb-10 bordb">
                                    <div
                                        className="icon-lg text-white bg-primary rounded-5"
                                    >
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

                    <div className="">
                        <h4 className="mid-text uppercase font-600 text-dark">Social Handles</h4>
                        {activeSocialHandles.length > 0 ? (
                            <div className="grid-cols-3 gap-12  py-20">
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

/**
 * 4. Top Profile Completeness Gauge Card
 */
const CompleteProfileCard = React.memo(({ completionPercentage, isIdentityVerified, onVerify }) => (
    <div
        className="rounded-5 p-20 text-white relative overflow-hidden bg-primary"
    >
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
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "100%",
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

/**
 * Main Profile Component
 */
const Profile = () => {
    const { roles, getRoles, fetchRoles: fetchRolesList } = useRoles();
    const { users, resetPassword: resetPasswordUser, dispatch } = useUsers();
    const { user: authUser } = useAuth();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState("account"); // 'account' | 'password' | 'address'
    const [previewImage, setPreviewImage] = useState("");

    const fileInputRef = useRef(null);
    const rolesRef = useRef(roles);
    const authUserRef = useRef(authUser);
    useEffect(() => {
        rolesRef.current = roles;
    }, [roles]);
    useEffect(() => {
        authUserRef.current = authUser;
    }, [authUser]);

    // User schema state matching mongoose userSchema
    const [profile, setProfile] = useState({
        _id: "",
        id: "",
        fullname: "",
        email: "",
        mobile: "",
        image: "",
        address: ["", ""],
        social: [],
        roleId: "",
        roleName: "Admin",
        isOtpVerified: false,
        isActive: true,
    });

    // Load roles on mount
    useEffect(() => {
        const loader = fetchRolesList || getRoles;
        loader?.({ isDeleted: false, limit: 100 });
    }, [fetchRolesList, getRoles]);

    // Normalize user payload from API/storage according to userSchema
    const normalizeUserData = useCallback(
        (u) => {
            if (!u || typeof u !== "object") return null;

            const rawId = u.id || u._id?.$oid || u._id || "USR-001";
            const rawRoleObj = typeof u.roleId === "object" ? u.roleId : null;
            const currentRoles = rolesRef.current || [];
            const matchedRole = currentRoles.find(
                (r) =>
                    String(r._id || r.id).toLowerCase() ===
                    String(u.roleId?._id || u.roleId || "").toLowerCase()
            );

            const rName =
                rawRoleObj?.rolename ||
                matchedRole?.rolename ||
                matchedRole?.name ||
                u.rolename ||
                u.role ||
                "Admin";

            let addrList = [];
            if (Array.isArray(u.address)) {
                addrList = u.address
                    .map((a) => (typeof a === "string" ? a : String(a || "")).trim())
                    .filter(Boolean);
            } else if (typeof u.address === "string" && u.address.trim()) {
                try {
                    const parsed = JSON.parse(u.address);
                    if (Array.isArray(parsed)) {
                        addrList = parsed.map(String).map((s) => s.trim()).filter(Boolean);
                    } else {
                        addrList = [u.address.trim()];
                    }
                } catch {
                    addrList = [u.address.trim()];
                }
            }
            if (addrList.length === 0) {
                addrList = [""];
            }

            let socialList = [];
            if (Array.isArray(u.social)) {
                socialList = u.social;
            } else if (typeof u.social === "string" && u.social.trim()) {
                try {
                    const parsed = JSON.parse(u.social);
                    if (Array.isArray(parsed)) socialList = parsed;
                } catch {
                    // ignore invalid social JSON
                }
            } else if (u.social && typeof u.social === "object") {
                socialList = Object.entries(u.social).map(([k, v]) => ({ [k]: v }));
            }

            return {
                _id: u._id || rawId,
                id: String(rawId),
                fullname: u.fullname || u.name || "",
                email: (u.email || "").toLowerCase().trim(),
                mobile: u.mobile || "",
                image: extractImageValue(u),
                address: addrList,
                social: socialList,
                roleId: u.roleId?._id || u.roleId || matchedRole?._id || "",
                roleName: rName,
                isOtpVerified: Boolean(u.isOtpVerified),
                isActive: u.isActive !== undefined ? Boolean(u.isActive) : true,
            };
        },
        []
    );

    useEffect(() => {
        let active = true;

        (async () => {
            try {
                const cached = getCurrentUser();
                const reduxUser = authUserRef.current;
                let remoteUser = null;
                try {
                    const res = await getUserProfileApi();
                    remoteUser = unwrapUserPayload(res);
                } catch {
                    // fallback to getUserByIdApi below
                }

                const validRemote =
                    remoteUser && typeof remoteUser === "object" && (remoteUser._id || remoteUser.id || remoteUser.email || remoteUser.fullname)
                        ? remoteUser
                        : null;

                let byIdUser = null;
                const lookupId = validRemote?._id || validRemote?.id || cached?._id || cached?.id || reduxUser?._id || reduxUser?.id;
                if (lookupId && (!validRemote || !extractImageValue(validRemote))) {
                    try {
                        const byIdRes = await getUserByIdApi(lookupId);
                        const parsed = unwrapUserPayload(byIdRes);
                        if (parsed && typeof parsed === "object" && (parsed._id || parsed.id || parsed.email || parsed.fullname)) {
                            byIdUser = parsed;
                        }
                    } catch {
                        // keep remote/cached fallback
                    }
                }

                const avatarCleared = Boolean(cached?._avatarCleared && !extractImageValue(validRemote) && !extractImageValue(byIdUser));
                const resolvedImage = avatarCleared
                    ? ""
                    : extractImageValue(validRemote) ||
                    extractImageValue(byIdUser) ||
                    extractImageValue(cached) ||
                    extractImageValue(reduxUser) ||
                    "";

                const mergedSource = {
                    ...(cached || {}),
                    ...(reduxUser || {}),
                    ...(byIdUser || {}),
                    ...(validRemote || {}),
                    image: resolvedImage,
                };
                const normalized = normalizeUserData(mergedSource);
                if (active && normalized) {
                    setProfile(normalized);
                    setPreviewImage(normalized.image || "");
                    setCurrentUser({ ...normalized, avatar: normalized.image || "" });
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

    const resolvedRoleName = useMemo(() => {
        if (roles?.length && profile.roleId) {
            const matched = roles.find(
                (r) => String(r._id || r.id).toLowerCase() === String(profile.roleId).toLowerCase()
            );
            if (matched?.rolename || matched?.name) return matched.rolename || matched.name;
        }
        return profile.roleName || "Admin";
    }, [roles, profile.roleId, profile.roleName]);

    const parsedSocial = useMemo(() => parseSocialArray(profile.social), [profile.social]);
    const hasGstNumber = Boolean(String(parsedSocial.gst || "").trim());

    // Profile completion calculation: Account (40%) + Address (30%) + All Social Media fields (30%) = 100%
    const completionPercentage = useMemo(() => {
        let score = 0;
        const hasAccount = Boolean(
            profile.fullname?.trim() &&
            profile.email?.trim() &&
            profile.mobile?.trim() &&
            (profile.image || previewImage)
        );
        const hasAddress = Boolean(
            profile.address?.some((a) => {
                const parsed = parseAddressString(a);
                return Boolean(parsed.street?.trim() && parsed.city?.trim() && parsed.state?.trim());
            })
        );
        const hasAllSocial = Object.values(parsedSocial).every((val) => Boolean(String(val || "").trim()));

        if (hasAccount) score += 40;
        if (hasAddress) score += 30;
        if (hasAllSocial) score += 30;
        return score;
    }, [profile.fullname, profile.email, profile.mobile, profile.image, profile.address, previewImage, parsedSocial]);

    const saveProfilePatch = useCallback(
        async (patch, successMessage, failMessage, rawFile = null) => {
            setSaving(true);
            try {
                const payload = {
                    id: profile.id,
                    fullname: profile.fullname,
                    email: profile.email,
                    mobile: profile.mobile,
                    image: profile.image || previewImage || "",
                    address: profile.address || ["", ""],
                    social: profile.social || [],
                    isOtpVerified: Boolean(profile.isOtpVerified),
                    isActive: Boolean(profile.isActive),
                    ...patch,
                };

                const buildFormData = (fileObj) => {
                    const fd = new FormData();
                    Object.entries(payload).forEach(([k, v]) => {
                        if (k === "image" && fileObj) {
                            fd.append("image", fileObj);
                        } else if (Array.isArray(v) || (v && typeof v === "object")) {
                            fd.append(k, JSON.stringify(v));
                        } else if (v !== undefined) {
                            fd.append(k, String(v));
                        }
                    });
                    return fd;
                };

                let updated = null;
                try {
                    const res = await updateProfileApi(payload);
                    updated = unwrapUserPayload(res);
                } catch {
                    if (rawFile) {
                        try {
                            const fdRes = await updateProfileApi(buildFormData(rawFile));
                            updated = unwrapUserPayload(fdRes);
                        } catch {
                            const targetId = profile._id || profile.id;
                            if (targetId) {
                                const res = await updateUserApi(targetId, payload);
                                updated = unwrapUserPayload(res);
                            }
                        }
                    } else {
                        const targetId = profile._id || profile.id;
                        if (targetId) {
                            const res = await updateUserApi(targetId, payload);
                            updated = unwrapUserPayload(res);
                        }
                    }
                }

                const validUpdated =
                    updated && typeof updated === "object" && (updated._id || updated.id || updated.email || updated.fullname)
                        ? updated
                        : null;
                const isClearingImg = patch?.image === "";
                const resolvedImg = isClearingImg
                    ? ""
                    : extractImageValue(validUpdated) || payload.image || "";
                const normalized = normalizeUserData({
                    ...profile,
                    ...payload,
                    ...(validUpdated || {}),
                    image: resolvedImg,
                });
                const merged = normalized
                    ? {
                        ...normalized,
                        image: resolvedImg,
                        avatar: resolvedImg,
                        _avatarCleared: isClearingImg,
                        rolename: normalized.roleName || profile.roleName || "Admin",
                        role: String(normalized.roleName || profile.roleName || "Admin").toLowerCase(),
                    }
                    : null;

                if (merged) {
                    setProfile(merged);
                    setPreviewImage(isClearingImg ? "" : resolvedImg);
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
                                    const isSame =
                                        uIds.some((id) => mIds.includes(id)) || (mEmail && uEmail === mEmail);
                                    return isSame ? { ...u, ...merged, image: resolvedImg, avatar: resolvedImg } : u;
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
        [profile, previewImage, normalizeUserData, dispatch, users]
    );

    // Handle Photo Upload (auto-save and sync across Header & User directory)
    const handlePhotoUpload = useCallback(
        async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
                const base64 = await fileToBase64(file);
                setPreviewImage(base64);
                setProfile((prev) => ({ ...prev, image: base64 }));
                await saveProfilePatch({ image: base64 }, "Profile photo updated!", "Failed to save profile photo", file);
            } catch {
                showToast("Failed to process image file", "danger");
            }
        },
        [saveProfilePatch]
    );

    // Handle Photo Delete
    const handleDeletePhoto = useCallback(async () => {
        setPreviewImage("");
        setProfile((prev) => ({ ...prev, image: "" }));
        if (fileInputRef.current) fileInputRef.current.value = "";
        await saveProfilePatch({ image: "" }, "Profile photo removed!", "Failed to remove profile photo");
    }, [saveProfilePatch]);

    // Update Account Information
    const handleUpdateAccount = useCallback(
        (formData) =>
            saveProfilePatch(
                {
                    fullname: (formData.fullname || "").trim(),
                    email: (formData.email || "").toLowerCase().trim(),
                    mobile: (formData.mobile || "").trim(),
                },
                "Account details updated successfully!",
                "Failed to update account details"
            ),
        [saveProfilePatch]
    );

    // Update Password via /api/auth/reset-password
    const handleUpdatePassword = useCallback(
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
                if (typeof resetPasswordUser === "function") {
                    await resetPasswordUser(payload).unwrap();
                } else {
                    await resetPasswordApi(payload);
                }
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

    // Update Address
    const handleUpdateAddress = useCallback(
        (addressData) => {
            let addressArray = [];
            if (Array.isArray(addressData)) {
                addressArray = addressData.map((a) => (typeof a === "string" ? a.trim() : formatAddressString(a))).filter(Boolean);
            } else if (addressData && typeof addressData === "object") {
                addressArray = [formatAddressString(addressData)].filter(Boolean);
            } else if (typeof addressData === "string" && addressData.trim()) {
                addressArray = [addressData.trim()];
            }
            return saveProfilePatch(
                { address: addressArray },
                "Address updated successfully!",
                "Failed to update address"
            );
        },
        [saveProfilePatch]
    );

    // Update Social Media & Business Handles
    const handleUpdateSocial = useCallback(
        (socialData) =>
            saveProfilePatch(
                { social: formatSocialArray(socialData) },
                "Social media details updated successfully!",
                "Failed to update social media details"
            ),
        [saveProfilePatch]
    );

    const handleVerifyIdentity = useCallback(() => {
        if (hasGstNumber) {
            showToast("Identity is verified via GST Number!", "success");
        } else {
            setActiveTab("social");
            showToast("Add your GST Number in the Social Media tab to verify your identity.", "warning");
        }
    }, [hasGstNumber]);

    const accountProfile = useMemo(
        () => ({ ...profile, roleName: resolvedRoleName }),
        [profile, resolvedRoleName]
    );

    const resolvedAvatar = useMemo(
        () => resolveImagePath(previewImage || profile.image || ""),
        [previewImage, profile.image],
    );

    if (loading) {
        return (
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
        );
    }

    return (
        <Container version='v0' className="bg-forth" style={{ height: "calc(100vh - 60px)" }}>
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                style={{ display: "none" }}
            />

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
                                        className={`flex items-center justify-between rounded-5 p-15 cursor-pointer ${isActive ? "bg-white" : "bordb"
                                            }`}
                                    >
                                        <div className="flex items-center gap-10">
                                            <div className={`icon-lg ${isActive ? "bg-forth" : "bg-forth border-ec"} rounded-5`}>
                                                {tab.icon}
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
                            onDeletePhoto={handleDeletePhoto}
                            onUpdateAccount={handleUpdateAccount}
                            saving={saving}
                            fileInputRef={fileInputRef}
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

                    {activeTab === "password" && (
                        <PasswordSection
                            onUpdatePassword={handleUpdatePassword}
                            saving={saving}
                        />
                    )}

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
