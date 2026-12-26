import React from 'react';
import { config, type IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faAnglesLeft,
  faAnglesRight,
  faArrowDown,
  faArrowLeft,
  faArrowPointer,
  faArrowRight,
  faArrowRotateLeft,
  faArrowRotateRight,
  faArrowUp,
  faArrowsUpDownLeftRight,
  faBars,
  faBezierCurve,
  faBorderAll,
  faBorderNone,
  faBoxArchive,
  faBoxOpen,
  faBraille,
  faCheck,
  faCheckDouble,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faChevronUp,
  faCircleCheck,
  faCircleDot,
  faCircleExclamation,
  faCircleHalfStroke,
  faCircleNodes,
  faCloudArrowUp,
  faCloudSun,
  faCode,
  faCropSimple,
  faDatabase,
  faDesktop,
  faDiamond,
  faDice,
  faDownload,
  faDroplet,
  faEraser,
  faExpand,
  faFileCircleCheck,
  faFileZipper,
  faFillDrip,
  faFilm,
  faFolderOpen,
  faGear,
  faGem,
  faGlobe,
  faGrip,
  faHardDrive,
  faHashtag,
  faHouse,
  faKey,
  faLayerGroup,
  faLeftRight,
  faLink,
  faLock,
  faLockOpen,
  faMagnifyingGlass,
  faMagnifyingGlassMinus,
  faMagnifyingGlassPlus,
  faMaximize,
  faMicrochip,
  faObjectGroup,
  faPalette,
  faPause,
  faPen,
  faPlay,
  faPlus,
  faReply,
  faRightLeft,
  faRightToBracket,
  faShare,
  faShapes,
  faShield,
  faShieldHalved,
  faShuffle,
  faSliders,
  faSun,
  faSwatchbook,
  faTableCells,
  faTableCellsLarge,
  faTableColumns,
  faTags,
  faTemperatureHalf,
  faTriangleExclamation,
  faUpDown,
  faUpload,
  faUserCheck,
  faUserPlus,
  faUsers,
  faVideo,
  faWandMagicSparkles,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import {
  faCircle as farCircle,
  faClock as farClock,
  faCopy as farCopy,
  faEnvelope as farEnvelope,
  faEye as farEye,
  faEyeSlash as farEyeSlash,
  faFileCode as farFileCode,
  faFileImage as farFileImage,
  faFileLines as farFileLines,
  faFloppyDisk as farFloppyDisk,
  faFolder as farFolder,
  faHeart as farHeart,
  faImage as farImage,
  faMoon as farMoon,
  faSquare as farSquare,
  faStar as farStar,
  faTrashCan as farTrashCan,
} from '@fortawesome/free-regular-svg-icons';
import {
  faDiscord,
  faFacebookF,
  faInstagram,
  faLinkedinIn,
  faPinterestP,
  faSnapchat,
  faThreads,
  faTiktok,
  faTwitch,
  faWhatsapp,
  faXTwitter,
  faYoutube,
} from '@fortawesome/free-brands-svg-icons';

// Keep CSS managed by Tailwind utility classes so w-*/h-* sizing always applies cleanly.
config.autoAddCss = false;

type StudioIconProps = Omit<React.SVGProps<SVGSVGElement>, 'ref'> & {
  size?: number | string;
  weight?: string;
  color?: string;
  strokeWidth?: number | string;
};

function createFaIcon(
  icon: IconDefinition,
  displayName: string,
  rotationStyle?: string
) {
  const Wrapped = React.forwardRef<SVGSVGElement, StudioIconProps>(
    ({ size, style, weight: _w, strokeWidth: _sw, className, color, ...props }, ref) => {
      const mergedStyle: React.CSSProperties = {
        display: 'inline-block',
        flexShrink: 0,
        verticalAlign: '-0.125em',
        ...(size !== undefined ? { width: size, height: size } : null),
        ...(rotationStyle ? { transform: rotationStyle } : null),
        ...(color ? { color } : null),
        ...style,
      };
      return (
        <FontAwesomeIcon
          ref={ref as React.Ref<SVGSVGElement>}
          icon={icon}
          className={className}
          style={mergedStyle}
          {...(props as Record<string, unknown>)}
        />
      );
    }
  );
  Wrapped.displayName = displayName;
  return Wrapped;
}

/* Brand & Social Logos (Font Awesome Brands) */
export const WhatsappLogo = createFaIcon(faWhatsapp, 'WhatsappLogo');
export const YoutubeLogo = createFaIcon(faYoutube, 'YoutubeLogo');
export const InstagramLogo = createFaIcon(faInstagram, 'InstagramLogo');
export const TiktokLogo = createFaIcon(faTiktok, 'TiktokLogo');
export const FacebookLogo = createFaIcon(faFacebookF, 'FacebookLogo');
export const XTwitterLogo = createFaIcon(faXTwitter, 'XTwitterLogo');
export const LinkedinLogo = createFaIcon(faLinkedinIn, 'LinkedinLogo');
export const PinterestLogo = createFaIcon(faPinterestP, 'PinterestLogo');
export const ThreadsLogo = createFaIcon(faThreads, 'ThreadsLogo');
export const SnapchatLogo = createFaIcon(faSnapchat, 'SnapchatLogo');
export const TwitchLogo = createFaIcon(faTwitch, 'TwitchLogo');
export const DiscordLogo = createFaIcon(faDiscord, 'DiscordLogo');

/* Semantic Studio Icons */
export const Aperture = createFaIcon(faCircleNodes, 'Aperture');
export const Tag = createFaIcon(faTags, 'Tag');
export const SunHorizon = createFaIcon(faCloudSun, 'SunHorizon');
export const Swatches = createFaIcon(faSwatchbook, 'Swatches');
export const Archive = createFaIcon(faBoxArchive, 'Archive');
export const DotsNine = createFaIcon(faBraille, 'DotsNine');
export const DiamondsFour = createFaIcon(faDiamond, 'DiamondsFour');

/* Unified Font Awesome Icons (Crisp Solid + Balanced Regular) */
export const AlertCircle = createFaIcon(faCircleExclamation, 'AlertCircle');
export const AlertTriangle = createFaIcon(faTriangleExclamation, 'AlertTriangle');
export const ArrowDown = createFaIcon(faArrowDown, 'ArrowDown');
export const ArrowDownRight = createFaIcon(faArrowRight, 'ArrowDownRight', 'rotate(45deg)');
export const ArrowLeft = createFaIcon(faArrowLeft, 'ArrowLeft');
export const ArrowRight = createFaIcon(faArrowRight, 'ArrowRight');
export const ArrowUp = createFaIcon(faArrowUp, 'ArrowUp');
export const ArrowUpRight = createFaIcon(faArrowRight, 'ArrowUpRight', 'rotate(-45deg)');
export const Check = createFaIcon(faCheck, 'Check');
export const CheckCheck = createFaIcon(faCheckDouble, 'CheckCheck');
export const CheckCircle2 = createFaIcon(faCircleCheck, 'CheckCircle2');
export const ChevronDown = createFaIcon(faChevronDown, 'ChevronDown');
export const ChevronLeft = createFaIcon(faChevronLeft, 'ChevronLeft');
export const ChevronRight = createFaIcon(faChevronRight, 'ChevronRight');
export const ChevronUp = createFaIcon(faChevronUp, 'ChevronUp');
export const Circle = createFaIcon(farCircle, 'Circle');
export const CircleDot = createFaIcon(faCircleDot, 'CircleDot');
export const Clock = createFaIcon(farClock, 'Clock');
export const Code2 = createFaIcon(faCode, 'Code2');
export const Contrast = createFaIcon(faCircleHalfStroke, 'Contrast');
export const Copy = createFaIcon(farCopy, 'Copy');
export const Cpu = createFaIcon(faMicrochip, 'Cpu');
export const Database = createFaIcon(faDatabase, 'Database');
export const Dices = createFaIcon(faDice, 'Dices');
export const Download = createFaIcon(faDownload, 'Download');
export const Droplet = createFaIcon(faDroplet, 'Droplet');
export const Eraser = createFaIcon(faEraser, 'Eraser');
export const Expand = createFaIcon(faExpand, 'Expand');
export const Eye = createFaIcon(farEye, 'Eye');
export const EyeOff = createFaIcon(farEyeSlash, 'EyeOff');
export const FileCheck = createFaIcon(faFileCircleCheck, 'FileCheck');
export const FileCode = createFaIcon(farFileCode, 'FileCode');
export const FileCode2 = createFaIcon(farFileCode, 'FileCode2');
export const FileImage = createFaIcon(farFileImage, 'FileImage');
export const FileJson = createFaIcon(farFileCode, 'FileJson');
export const Film = createFaIcon(faFilm, 'Film');
export const FlipHorizontal = createFaIcon(faLeftRight, 'FlipHorizontal');
export const FlipHorizontal2 = createFaIcon(faLeftRight, 'FlipHorizontal2');
export const FlipVertical = createFaIcon(faUpDown, 'FlipVertical');
export const FolderArchive = createFaIcon(faFileZipper, 'FolderArchive');
export const FolderKanban = createFaIcon(faTableColumns, 'FolderKanban');
export const Frame = createFaIcon(faCropSimple, 'Frame');
export const Globe = createFaIcon(faGlobe, 'Globe');
export const Grid = createFaIcon(faTableCellsLarge, 'Grid');
export const Grid3X3 = createFaIcon(faTableCells, 'Grid3X3');
export const HardDrive = createFaIcon(faHardDrive, 'HardDrive');
export const Hash = createFaIcon(faHashtag, 'Hash');
export const Heart = createFaIcon(farHeart, 'Heart');
export const Home = createFaIcon(faHouse, 'Home');
export const Image = createFaIcon(farImage, 'Image');
export const ImageIcon = createFaIcon(farImage, 'ImageIcon');
export const Key = createFaIcon(faKey, 'Key');
export const Layers = createFaIcon(faLayerGroup, 'Layers');
export const Link2 = createFaIcon(faLink, 'Link2');
export const Lock = createFaIcon(faLock, 'Lock');
export const LogIn = createFaIcon(faRightToBracket, 'LogIn');
export const Mail = createFaIcon(farEnvelope, 'Mail');
export const Maximize = createFaIcon(faMaximize, 'Maximize');
export const Maximize2 = createFaIcon(faExpand, 'Maximize2');
export const Menu = createFaIcon(faBars, 'Menu');
export const Monitor = createFaIcon(faDesktop, 'Monitor');
export const Moon = createFaIcon(farMoon, 'Moon');
export const MousePointer2 = createFaIcon(faArrowPointer, 'MousePointer2');
export const Move = createFaIcon(faArrowsUpDownLeftRight, 'Move');
export const Package = createFaIcon(faBoxOpen, 'Package');
export const PaintBucket = createFaIcon(faFillDrip, 'PaintBucket');
export const Palette = createFaIcon(faPalette, 'Palette');
export const PanelRightClose = createFaIcon(faAnglesRight, 'PanelRightClose');
export const PanelRightOpen = createFaIcon(faAnglesLeft, 'PanelRightOpen');
export const Pause = createFaIcon(faPause, 'Pause');
export const Pencil = createFaIcon(faPen, 'Pencil');
export const Play = createFaIcon(faPlay, 'Play');
export const Plus = createFaIcon(faPlus, 'Plus');
export const Proportions = createFaIcon(faBezierCurve, 'Proportions');
export const RectangleHorizontal = createFaIcon(faBorderAll, 'RectangleHorizontal');
export const Redo2 = createFaIcon(faShare, 'Redo2');
export const RefreshCw = createFaIcon(faArrowRotateRight, 'RefreshCw');
export const Replace = createFaIcon(faRightLeft, 'Replace');
export const RotateCcw = createFaIcon(faArrowRotateLeft, 'RotateCcw');
export const Save = createFaIcon(farFloppyDisk, 'Save');
export const Scan = createFaIcon(faExpand, 'Scan');
export const Search = createFaIcon(faMagnifyingGlass, 'Search');
export const Settings = createFaIcon(faGear, 'Settings');
export const Shapes = createFaIcon(faShapes, 'Shapes');
export const Shield = createFaIcon(faShield, 'Shield');
export const ShieldCheck = createFaIcon(faShieldHalved, 'ShieldCheck');
export const Shuffle = createFaIcon(faShuffle, 'Shuffle');
export const Sliders = createFaIcon(faSliders, 'Sliders');
export const SlidersHorizontal = createFaIcon(faSliders, 'SlidersHorizontal');
export const Sparkle = createFaIcon(faBraille, 'Sparkle');
export const Sparkles = createFaIcon(faGem, 'Sparkles');
export const Square = createFaIcon(farSquare, 'Square');
export const SquareDashed = createFaIcon(faBorderNone, 'SquareDashed');
export const SquareDashedMousePointer = createFaIcon(faObjectGroup, 'SquareDashedMousePointer');
export const Star = createFaIcon(farStar, 'Star');
export const Sun = createFaIcon(faSun, 'Sun');
export const Thermometer = createFaIcon(faTemperatureHalf, 'Thermometer');
export const Trash2 = createFaIcon(farTrashCan, 'Trash2');
export const Undo2 = createFaIcon(faReply, 'Undo2');
export const Unlock = createFaIcon(faLockOpen, 'Unlock');
export const Upload = createFaIcon(faUpload, 'Upload');
export const UserCheck = createFaIcon(faUserCheck, 'UserCheck');
export const UserPlus = createFaIcon(faUserPlus, 'UserPlus');
export const Users = createFaIcon(faUsers, 'Users');
export const Video = createFaIcon(faVideo, 'Video');
export const Wand2 = createFaIcon(faWandMagicSparkles, 'Wand2');
export const X = createFaIcon(faXmark, 'X');
export const ZoomIn = createFaIcon(faMagnifyingGlassPlus, 'ZoomIn');
export const ZoomOut = createFaIcon(faMagnifyingGlassMinus, 'ZoomOut');

/* Additional Font Awesome re-exports */
export const BoundingBox = createFaIcon(faObjectGroup, 'BoundingBox');
export const FileText = createFaIcon(farFileLines, 'FileText');
export const FolderSimple = createFaIcon(farFolder, 'FolderSimple');
export const FolderOpen = createFaIcon(faFolderOpen, 'FolderOpen');
export const CloudUpload = createFaIcon(faCloudArrowUp, 'CloudUpload');
export const GridFour = createFaIcon(faGrip, 'GridFour');
