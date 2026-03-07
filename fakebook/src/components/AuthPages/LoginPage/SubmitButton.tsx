type SubmitButtonProps = {
  onClick: () => void;
};

function SubmitButton({onClick}: SubmitButtonProps){
    return (
        <div>
            <div>
            <button type="button" onClick={onClick}>Bejelentkezés</button>
        </div>
        </div>
    )
}

export default SubmitButton;